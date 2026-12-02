import { Router } from "express";
import { authenticate } from "../../middlewares/organizer-auth.middleware";
import { bookingController } from "./booking.controller";

const route = Router();

route.post("/", authenticate, bookingController.createBooking);

export const bookingRoute = route;
