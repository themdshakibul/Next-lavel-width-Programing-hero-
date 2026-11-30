import { Router } from "express";
import { eventController } from "./event.controller";

const route = Router();

route.post("/", eventController.createEvent);

export const eventRoute = route;
