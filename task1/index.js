import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import oldRouter from "./router/old.router.js";
import newRouter from "./router/new.router.js";
import { vectorStore } from "./utils/vectorStore.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get("/", (req, res) => {
    res.send("Hello World!");
});

app.use("/old-api", oldRouter);
app.use("/new-api", newRouter);

const PORT = 3000;

app.listen(PORT, async () => {
    console.log(`Server started on port ${PORT}`);
    try {
        await vectorStore.initialize();
    } catch (error) {
        console.error("Failed to initialize vector store:", error.message);
    }
});
