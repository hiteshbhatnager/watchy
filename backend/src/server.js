import "dotenv/config";
import dns from "node:dns";
import { app } from "./app.js";
import connectDB from "./db/index.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const port = process.env.PORT || 8000;

connectDB()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server is running at port ${port}`);
        });
    })
    .catch((err) => {
        console.log("Error in DB connection", err);
    });
