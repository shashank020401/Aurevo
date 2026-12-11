import { Project } from "../models/Project.js"
import { reviseProject } from "../services/ai.js"
import { applyOperations } from '../services/diff.js'

export function buildManifest(files) {
    const manifest = []
    for (const [path, entry] of Object.entries(files)) {
        manifest.push({
            path,
            hash: entry.hash,
            size: entry.content.length
        })
    }
    return manifest
}

//POST /api/projects/:id/chat
export async function chat(req, res) {
    const { prompt } = req.body

    if (!prompt || typeof prompt !== "string") {
        res.status(400).json({
            error: "Please describe what you want to build."
        })
        return
    }

    if (!req.user) {
        res.status(401).json({
            error: "Unauthorized"
        })
        return
    }

    const project = await Project.findOne({
        _id: req.params.id,
        owner: req.user.userId
    });

    if (!project) {
        res.status(404).json({
            error: "The requested project is unavailable."
        })
        return
    }

    // Set Status & Save Prompt
    project.status = "Revising",
        project.messages.push({
            role: "user",
            content: prompt,
            timestamp: new Date()
        })
    await project.save()

    try {

        // Build Compact Manifest
        const manifest = buildManifest(project.files)

        // Include All File Contents 
        const relevantFiles = {}
        for (const [path, entry] of Object.entries(project.files)) {
            relevantFiles[path] = entry.content
        }

        // Recent Msgs For Context
        const recentMessages = project.messages.slice(-4).map((m) => ({
            role: m.role,
            content: m.content
        }))

        console.log(
            `[Aurevo AI] Initiating project revision | Project: ${project._id} | Prompt: "${prompt.slice(0, 80)}..." | Files: ${manifest.length} | Manifest size: ${JSON.stringify(manifest).length} chars`
        )

        // Call AI + Relevant Files
        const result = await reviseProject(prompt, manifest, relevantFiles, recentMessages)

        console.log(`[Aurevo AI] Revision plan ready | Operations: ${result.operations.length} | Summary: ${result.description}`);

        // Apply Operations
        const { files: updatedFiles, applied, errors } = applyOperations(project.files, result.operations)
        if (errors.length > 0) {
            console.warn(`[Aurevo Diff] Failed to apply revision operations:`, errors);
        }

        // Update Proj In DB
        project.files = updatedFiles
        project.markModified("files")
        project.version += 1;
        project.status = "Completed"
        project.messages.push({
            role: "assistant",
            content: result.description + (errors.length > 0
                ? `\n\nSome changes could not be applied: ${errors.join(", ")}`
                : ""),
        })

        await project.save()

        // Return Updated Proj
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
            applied,
            errors,
            aiDescription: result.description,
        })

    } catch (err) {
        console.error(`[Aurevo AI] Project revision failed: ${err.message}`);
        project.status = "Completed"
        await project.save()
        res.status(500).json({
            error: err.message || "Unable to apply your requested changes. Please try again."
        })
    }

}