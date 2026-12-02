import { Router } from "express";
import {
  authenticate,
  organizerAuth,
} from "../../middleware/auth.middleware";
import { eventController } from "./event.controller";

const route = Router();

route.get("/", eventController.getAllEvents);
route.get("/:id", eventController.getSingleEvent);
route.post("/", organizerAuth, eventController.createEvent);
route.patch("/:id", authenticate, eventController.updateEvent);
route.delete("/:id", authenticate, eventController.deleteEvent);

export const eventRoute = route;
