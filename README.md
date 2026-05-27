# GitHub MCP Server

A Model Context Protocol (MCP) server that connects any MCP-compatible AI (like Claude) to GitHub.

## Tools Available
- list_repos — List all repositories for a GitHub user
- create_repo — Create a new repository
- create_issue — Create an issue in a repository
- list_issues — List all issues in a repository
- read_file — Read a file from a repository

## Setup
1. Clone the repo: git clone https://github.com/VedantGade24/github-mcp-server.git
2. Install dependencies: npm install
3. Add your GitHub token in a .env file: GITHUB_TOKEN=your_token_here
4. Add to Claude Desktop config and restart

## Built by Vedant Gade