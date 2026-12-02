import { Router } from "express";
import { organizerAuth } from "../../middlewares/organizer-auth.middleware";
import { eventController } from "./event.controller";

const route = Router();

route.get("/", eventController.getAllEvents);
route.post("/", eventController.createEvent);
route.patch("/:id", organizerAuth, eventController.updateEvent);
route.delete("/:id", organizerAuth, eventController.deleteEvent);

export const eventRoute = route;
