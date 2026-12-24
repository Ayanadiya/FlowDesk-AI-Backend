import { Request, Response } from "express";
import prisma from "../config/prisma.js";

const priorities = ["low", "medium", "high"];

export const createTask = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      projectId,
      title,
      description,
      priority,
      estimatedHours,
    } = req.body;

    if (!projectId || !title?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project ID and task title are required",
      });
    }

    if (
      priority !== undefined &&
      !priorities.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority",
      });
    }

    if (
      estimatedHours !== undefined &&
      (!Number.isInteger(estimatedHours) || estimatedHours < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Estimated hours must be a positive integer",
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const task = await prisma.task.create({
      data: {
        projectId,
        title: title.trim(),
        description,
        priority: priority || "medium",
        estimatedHours: estimatedHours ?? 1,
      },
    });

    return res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("Create task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create task",
    });
  }
};

export const getTasksByProject = async (
  req: Request,
  res: Response
) => {
  try {
    const projectId = Array.isArray(req.params.projectId)
  ? req.params.projectId[0]
  : req.params.projectId;

    const tasks = await prisma.task.findMany({
      where: { projectId },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error("Get tasks error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch tasks",
    });
  }
};

export const updateTask = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Array.isArray(req.params.id)
  ? req.params.id[0]
  : req.params.id;

    const {
      title,
      description,
      priority,
      estimatedHours,
      isCompleted,
    } = req.body;

    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Task title cannot be empty",
      });
    }

    if (
      priority !== undefined &&
      !priorities.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority",
      });
    }

    if (
      estimatedHours !== undefined &&
      (!Number.isInteger(estimatedHours) || estimatedHours < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Estimated hours must be a positive integer",
      });
    }

    if (
      isCompleted !== undefined &&
      typeof isCompleted !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isCompleted must be a boolean",
      });
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description }),
        ...(priority !== undefined && { priority }),
        ...(estimatedHours !== undefined && { estimatedHours }),
        ...(isCompleted !== undefined && { isCompleted }),
      },
    });

    return res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error("Update task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update task",
    });
  }
};

export const deleteTask = async (
  req: Request,
  res: Response
) => {
  try {
   const id = Array.isArray(req.params.id)
  ? req.params.id[0]
  : req.params.id;

    await prisma.task.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("Delete task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete task",
    });
  }
};