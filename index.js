import { readFileSync } from 'fs'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { Octokit } from '@octokit/rest'

// Load .env manually
const env = readFileSync('C:\\Users\\Vedant\\Desktop\\github-mcp-server\\.env', 'utf8').trim()
env.split('\n').forEach(line => {
    const idx = line.indexOf('=')
    const key = line.substring(0, idx).trim()
    const value = line.substring(idx + 1).trim()
    process.env[key] = value
})

// Setup GitHub client
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN })

// Create MCP server
const server = new Server(
    { name: 'github-mcp-server', version: '1.0.0' },
    { capabilities: { tools: {} } }
)

// List all available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'list_repos',
                description: 'List all GitHub repositories for a user',
                inputSchema: {
                    type: 'object',
                    properties: {
                        username: { type: 'string', description: 'GitHub username' }
                    },
                    required: ['username']
                }
            },
            {
                name: 'create_repo',
                description: 'Create a new GitHub repository',
                inputSchema: {
                    type: 'object',
                    properties: {
                        name: { type: 'string', description: 'Repository name' },
                        description: { type: 'string', description: 'Repository description' },
                        isPrivate: { type: 'boolean', description: 'Make it private?' }
                    },
                    required: ['name']
                }
            },
            {
                name: 'create_issue',
                description: 'Create an issue in a GitHub repository',
                inputSchema: {
                    type: 'object',
                    properties: {
                        owner: { type: 'string', description: 'Repository owner' },
                        repo: { type: 'string', description: 'Repository name' },
                        title: { type: 'string', description: 'Issue title' },
                        body: { type: 'string', description: 'Issue description' }
                    },
                    required: ['owner', 'repo', 'title']
                }
            },
            {
                name: 'list_issues',
                description: 'List all issues in a GitHub repository',
                inputSchema: {
                    type: 'object',
                    properties: {
                        owner: { type: 'string', description: 'Repository owner' },
                        repo: { type: 'string', description: 'Repository name' }
                    },
                    required: ['owner', 'repo']
                }
            },
            {
                name: 'read_file',
                description: 'Read a file from a GitHub repository',
                inputSchema: {
                    type: 'object',
                    properties: {
                        owner: { type: 'string', description: 'Repository owner' },
                        repo: { type: 'string', description: 'Repository name' },
                        path: { type: 'string', description: 'File path in the repo' }
                    },
                    required: ['owner', 'repo', 'path']
                }
            }
        ]
    }
})

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params

    try {
        if (name === 'list_repos') {
            const { data } = await octokit.rest.repos.listForUser({ username: args.username })
            const repos = data.map(r => `${r.name} — ${r.description || 'No description'} (⭐ ${r.stargazers_count})`)
            return { content: [{ type: 'text', text: repos.join('\n') }] }
        }

        if (name === 'create_repo') {
            const { data } = await octokit.rest.repos.createForAuthenticatedUser({
                name: args.name,
                description: args.description || '',
                private: args.isPrivate || false,
                auto_init: true
            })
            return { content: [{ type: 'text', text: `Repo created: ${data.html_url}` }] }
        }

        if (name === 'create_issue') {
            const { data } = await octokit.rest.issues.create({
                owner: args.owner,
                repo: args.repo,
                title: args.title,
                body: args.body || ''
            })
            return { content: [{ type: 'text', text: `Issue created: ${data.html_url}` }] }
        }

        if (name === 'list_issues') {
            const { data } = await octokit.rest.issues.listForRepo({
                owner: args.owner,
                repo: args.repo
            })
            if (data.length === 0) return { content: [{ type: 'text', text: 'No issues found.' }] }
            const issues = data.map(i => `#${i.number}: ${i.title} (${i.state})`)
            return { content: [{ type: 'text', text: issues.join('\n') }] }
        }

        if (name === 'read_file') {
            const { data } = await octokit.rest.repos.getContent({
                owner: args.owner,
                repo: args.repo,
                path: args.path
            })
            const content = Buffer.from(data.content, 'base64').toString('utf8')
            return { content: [{ type: 'text', text: content }] }
        }

        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }] }

    } catch (error) {
        return { content: [{ type: 'text', text: `Error: ${error.message}` }] }
    }
})

// Start the server
const transport = new StdioServerTransport()
await server.connect(transport)
console.error('GitHub MCP Server running!')