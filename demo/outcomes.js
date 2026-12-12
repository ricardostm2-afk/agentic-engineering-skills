const outcomes = [
  {
    "tests": 7,
    "regression": false,
    "source": "return a.createdAt > b.createdAt;",
    "checks": [
      false,
      true,
      false,
      false,
      false,
      false,
      false,
      true
    ],
    "orders": [
      {
        "input": [
          "old",
          "mid",
          "recent"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      },
      {
        "input": [
          "old",
          "recent",
          "mid"
        ],
        "output": [
          "old",
          "recent",
          "mid"
        ]
      },
      {
        "input": [
          "mid",
          "old",
          "recent"
        ],
        "output": [
          "mid",
          "old",
          "recent"
        ]
      },
      {
        "input": [
          "mid",
          "recent",
          "old"
        ],
        "output": [
          "mid",
          "recent",
          "old"
        ]
      },
      {
        "input": [
          "recent",
          "old",
          "mid"
        ],
        "output": [
          "recent",
          "old",
          "mid"
        ]
      },
      {
        "input": [
          "recent",
          "mid",
          "old"
        ],
        "output": [
          "recent",
          "mid",
          "old"
        ]
      }
    ]
  },
  {
    "tests": 7,
    "regression": true,
    "source": "return a.createdAt - b.createdAt;",
    "checks": [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true
    ],
    "orders": [
      {
        "input": [
          "old",
          "mid",
          "recent"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      },
      {
        "input": [
          "old",
          "recent",
          "mid"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      },
      {
        "input": [
          "mid",
          "old",
          "recent"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      },
      {
        "input": [
          "mid",
          "recent",
          "old"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      },
      {
        "input": [
          "recent",
          "old",
          "mid"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      },
      {
        "input": [
          "recent",
          "mid",
          "old"
        ],
        "output": [
          "old",
          "mid",
          "recent"
        ]
      }
    ]
  }
];
