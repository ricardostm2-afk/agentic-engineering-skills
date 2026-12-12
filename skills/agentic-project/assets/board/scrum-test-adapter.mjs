// Test-only adapter for the board CLIs.
//
// The CLI is intentionally a process entrypoint: it reads SCRUM_* at module load, writes its
// result to file descriptors 1/2 and exits. Starting that entrypoint for every ordinary fixture
// setup dominates these suites, so this adapter runs the unchanged entrypoint source in one
// reusable worker thread. Every request imports a fresh file-URL module with a cache-busting query,
// which preserves the CLI's module-load state and environment boundary while avoiding a process launch. Tests that
// exercise process, stream, signal, lock, hook or wrapper behavior continue to use spawn().
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { MessageChannel, Worker, parentPort, receiveMessageOnPort, workerData } from 'node:worker_threads'

function replaceEnvironment(next) {
  const previous = { ...process.env }
  for (const key of Object.keys(process.env)) delete process.env[key]
  Object.assign(process.env, next)
  return previous
}

function restoreEnvironment(previous) {
  for (const key of Object.keys(process.env)) delete process.env[key]
  Object.assign(process.env, previous)
}

async function execute(request) {
  const previousEnv = replaceEnvironment(request.env)
  const previousArgv = process.argv
  const previousWriteSync = fs.writeSync
  const previousExit = process.exit
  let stdout = ''
  let stderr = ''
  const exit = Symbol()
  let code = 1

  fs.writeSync = function writeSync(fd, buffer, offset, length, position) {
    if (fd === 1 || fd === 2) {
      const input = Buffer.from(buffer)
      const start = offset ?? 0
      const end = length == null ? input.byteLength : start + length
      const text = input.subarray(start, end).toString()
      if (fd === 1) stdout += text
      else stderr += text
      return end - start
    }
    return previousWriteSync.apply(this, arguments)
  }
  process.exit = (exitCode = 0) => {
    code = exitCode
    throw exit
  }
  process.argv = [process.execPath, request.cli, ...request.args.map(String)]

  try {
    await import(`${pathToFileURL(request.cli).href}?run=${request.sequence}`)
    code = 0
  } catch (e) {
    if (e !== exit) throw e
  } finally {
    fs.writeSync = previousWriteSync
    process.exit = previousExit
    process.argv = previousArgv
    restoreEnvironment(previousEnv)
  }
  return { code, stdout, stderr }
}

// A single request runs at a time. Send the actual response before waking the
// synchronous caller. Only the signal is shared, so the reply has no fixed size.
if (workerData?.boardWorker) {
  const { port, signal } = workerData
  parentPort.on('message', async request => {
    try { port.postMessage(await execute(request)) }
    catch (error) { port.postMessage({ adapterError: String(error?.stack ?? error) }) }
    Atomics.store(signal, 0, 1)
    Atomics.notify(signal, 0)
  })
}

export function createCliAdapter(cli) {
  const { port1, port2 } = new MessageChannel()
  const signal = new Int32Array(new SharedArrayBuffer(4))
  const worker = new Worker(new URL(import.meta.url), {
    workerData: { boardWorker: true, signal, port: port2 }, transferList: [port2],
  })
  worker.unref()
  port1.unref()
  let sequence = 0
  let stopped = false
  return (args, env) => {
    if (stopped) throw new Error('board test worker stopped')
    Atomics.store(signal, 0, 0)
    worker.postMessage({ cli, args, env, sequence: sequence++ })
    if (Atomics.wait(signal, 0, 0, 30_000) === 'timed-out') {
      stopped = true
      void worker.terminate()
      throw new Error(`CLI test adapter timed out: ${cli}`)
    }
    const { message } = receiveMessageOnPort(port1)
    if (message.adapterError) throw new Error(message.adapterError)
    return message
  }
}
