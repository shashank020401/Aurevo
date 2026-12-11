import { Project } from '../models/Project.js'
import crypto from 'crypto'
import { generateProject } from '../services/ai.js'

function hashContent(content) {
    return crypto.createHash('md5').update(content).digest("hex").slice(0, 12)
}

// POST /api/projects
export async function createProject(req, res) {
    const { prompt } = req.body
    if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({
            error: 'Prompt Is Required'
        })
        return
    }

    if (!req.user) {
        res.status(401).json({
            error: 'UnAuthorized'
        })
        return
    }

    // Create Proj in DB Immediately 
    const project = await Project.create({
        name: 'Crafting your website blueprint...',
        description: prompt,
        files: {},
        messages: [
            { role: "user", content: prompt },
            { role: "assistant", content: 'Architecting your project...' }
        ],
        version: 0,
        owner: req.user.userId,
        status: 'Pending',
        filesPlanned: [],
        filesGenerated: [],
        currentFile: null,
        error: null
    })

    // Start BG Generation
    runBackgroundGeneration(project._id.toString(), prompt).catch((err) => {
        console.error(`[Aurevo AI] Critical generation failure | Project: ${project._id}`, err);
    })

    res.status(201).json({
        _id: project._id,
        name: project.name,
        description: project.description,
        files: {},
        messages: project.messages,
        version: project.version,
        status: project.status,
        filesPlanned: project.filesPlanned,
        filesGenerated: project.filesGenerated,
        currentFile: project.currentFile,
        error: project.error,
        createdAt: project.createdAt
    })

}

// BG Worker To Progessive Generate Files & Update DB
async function runBackgroundGeneration(projectId, prompt) {
    let pendingFileSave = Promise.resolve()

    try {

        console.log(`[Aurevo AI] Initiating website generation | Project: ${projectId}`)
        const result = await generateProject(prompt, {
            onPlan: async (plan) => {
                console.log(`[Aurevo AI] Project blueprint ready | Project: ${projectId} | Files planned: ${plan.files.length}`);
                const fileList = plan.files.map((f) => `- \`${f.path}\`: ${f.description}`).join("\n")

                await Project.findByIdAndUpdate(projectId, {
                    name: plan.projectName || "Generation Complete",
                    status: 'Generating',
                    filesPlanned: plan.files,
                    $push: {
                        messages: {
                            role: "assistant",
                            content: `Your website blueprint is ready :\n${fileList}`,
                            timestamp: new Date(),
                        }
                    }
                })
            },
            onFileStart: async (path) => {
                console.log(`[Aurevo AI] Generating file: ${path} | Project: ${projectId}`);
                await Project.findByIdAndUpdate(projectId, {
                    currentFile: path
                })
            },
            onFileComplete: (path, code) => {
                // Each save replaces the files object, so serialize concurrent completions.
                const save = pendingFileSave.then(async () => {
                    const project = await Project.findById(projectId)
                    if (!project) return

                    project.files[path] = { content: code, hash: hashContent(code) }
                    project.filesGenerated.addToSet(path)
                    project.messages.push({
                        role: "assistant",
                        content: `Successfully generated "${path}"`,
                        timestamp: new Date(),
                    })
                    project.markModified("files")
                    await project.save()
                })
                pendingFileSave = save.catch(() => {})
                return save
            }
        })

        console.log(`[Aurevo AI] Project generated successfully | Project: ${projectId}`);

        const project = await Project.findById(projectId)
        if (project) {
            project.status = "Completed"
            project.currentFile = null
            project.version = 1;
            if (result.description) {
                project.name = result.description
            }
            project.messages.push({
                role: "assistant",
                content: `Your website is ready! Preview, edit, and make it yours.`,
                timestamp: new Date()
            })
            await project.save()
        }

    } catch (err) {
        const providerError = err.lastError ?? err;
        const message = providerError.statusCode === 429
            ? "The AI provider rate limit was reached. Please try again when quota is available."
            : err.message;
        console.error(`[Aurevo AI] Critical generation failure | Project: ${projectId} | ${message}`);

        await Project.findByIdAndUpdate(projectId, {
            status: "Failed",
            currentFile: null,
            error: message,
            $push: {
                messages: {
                    role: "assistant",
                    content: `Website generation failed: ${message}`,
                    timestamp: new Date(),
                }
            }
        })
    }
}

// GET /api/projects
export async function listProjects(req, res) {
    if (!req.user) {
        res.status(401).json({
            error: 'UnAuthorized'
        })
        return
    }

    const projects = await Project.find(
        {
            owner: req.user.userId
        },
        {
            name: 1,
            description: 1,
            version: 1,
            createdAt: 1,
            updatedAt: 1
        }
    ).sort({
        updatedAt: -1
    })

    res.json(projects)
}

// GET /api/projects/:id
export async function getProject(req, res) {
    if (!req.user) {
        res.status(401).json({
            error: 'UnAuthorized'
        })
        return
    }

    const project = await Project.findOne({
        _id: req.params.id, owner: req.user.userId
    })

    if (!project) {
        res.status(404).json({
            error: 'The requested project could not be found.'
        })
        return
    }

    const filesObj = {}
    for (const [path, entry] of Object.entries(project.files)) {
        filesObj[path] = entry.content
    }

    res.json({
        _id: project._id,
        name: project.name,
        description: project.description,
        files: filesObj,
        messages: project.messages,
        version: project.version,
        status: project.status,
        filesPlanned: project.filesPlanned,
        filesGenerated: project.filesGenerated,
        currentFile: project.currentFile,
        error: project.error,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt
    })
}

// GET /api/projects/:id
export async function deleteProject(req, res) {
    if (!req.user) {
        res.status(401).json({
            error: 'UnAuthorized'
        })
        return
    }

    const result = await Project.findOneAndDelete({
        _id: req.params.id,
        owner: req.user.userId
    })
    if (!result) {
        res.status(404).json({
            error: 'The requested project could not be found.'
        })
        return
    }
    res.json({
        success: true
    })
}

// PUT /api/projects/:id/files
export async function updateProjectFiles(req, res) {
    const { files } = req.body

    if (!files || typeof files !== 'object') {
        res.status(401).json({
            error: 'Please provide a valid files object.'
        })
        return
    }

    if (!req.user) {
        res.status(401).json({
            error: 'Unauthorized'
        })
        return
    }

    const project = await Project.findOne({
        _id: req.params.id,
        owner: req.user.userId
    })

    if (!project) {
        res.status(404).json({
            error: 'Unable to locate the project.'
        })
        return
    }

    // Rebuild Proj Files Map 

    const newFiles = {}
    for (const [path, content] of Object.entries(files)) {
        if (typeof content === 'string') {
            newFiles[path] = {
                content,
                hash: hashContent(content)
            }
        }
    }

    project.files = newFiles
    await project.save()

    const filesObj = {};
    for (const [path, entry] of Object.entries(project.files)) {
        filesObj[path] = entry.content
    }

    res.json({
        _id: project._id,
        name: project.name,
        description: project.description,
        files: filesObj,
        messages: project.messages,
        version: project.version,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt
    })
}

// POST /api/projects/:id/publish
export async function publishProject(req, res) {
    if (!req.user) {
        res.status(401).json({
            error: 'Unauthorized'
        })
        return
    }

    const project = await Project.findOneAndUpdate(
        {
            _id: req.params.id,
            owner: req.user.userId
        },
        {
            published: true
        },
        {
            returnDocument: 'after'
        }
    )

    if (!project) {
        res.status(404).json({
            error: 'Unable to locate the project.'
        })
        return
    }

    res.json({
        success: true,
        published: project.published
    })
}

// GET /api/projects/:id
export async function getPublicProject(req, res) {
    const project = await Project.findById(req.params.id)

    if (!project) {
        res.status(404).json({
            error: 'Unable to locate the project.'
        })
        return
    }

    if (!project.published) {
        res.status(403).json({
            error: "This project is yet to go live."
        })
        return
    }

    const filesObj = {};
    for (const [path, entry] of Object.entries(project.files)) {
        filesObj[path] = entry.content
    }

    res.json({
        _id: project._id,
        name: project.name,
        description: project.description,
        files: filesObj,
        version: project.version,
    })
}
