import { Router } from "express";
import { eventController } from "./event.controller";

const route = Router();

route.get("/", eventController.getAllEvents);
route.post("/", eventController.createEvent);

export const eventRoute = route;
