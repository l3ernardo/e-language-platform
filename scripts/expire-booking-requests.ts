import { expireAllPendingBookingRequests } from "../src/lib/booking/booking-expiry";
import { prisma } from "../src/lib/prisma";

expireAllPendingBookingRequests()
  .then(result => console.log("Booking expiry:", result))
  .catch(error => { console.error("Booking expiry failed:", error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
