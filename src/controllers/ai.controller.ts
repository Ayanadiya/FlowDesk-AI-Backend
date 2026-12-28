
import { Request, Response } from "express";
import prisma from "../config/prisma.js";
import { generateTaskPlan } from "../services/ai.service.js";

export const generateTasks = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { projectId, projectDescription } = req.body;

    // Validate request body
    if (
      typeof projectId !== "string" ||
      typeof projectDescription !== "string" ||
      !projectDescription.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Valid projectId and projectDescription are required."
      });
      return;
    }

    // Check whether the project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId }
    });

    if (!project) {
      res.status(404).json({
        success: false,
        message: "Project not found."
      });
      return;
    }

    // Generate tasks using Gemini
    const generatedTasks = await generateTaskPlan(
      projectDescription.trim()
    );

    // Save all generated tasks in a database transaction
    const savedTasks = await prisma.$transaction(
      generatedTasks.map((task) =>
        prisma.task.create({
          data: {
            projectId,
            title: task.title,
            description: task.description,
            priority: task.priority,
            estimatedHours: task.estimatedHours
          }
        })
      )
    );

    res.status(201).json({
      success: true,
      message: "AI task plan generated and saved successfully.",
      data: {
        projectId,
        projectName: project.name,
        totalTasks: savedTasks.length,
        tasks: savedTasks
      }
    });
  } catch (error) {
    console.error("AI task generation error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to generate and save tasks. Please try again."
    });
  }
};
