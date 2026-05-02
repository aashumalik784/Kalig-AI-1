import { Router, type IRouter } from "express";
import healthRouter from "./health";
import imageRouter from "./image/index";
import videoRouter from "./video/index";
import galleryRouter from "./gallery/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/image", imageRouter);
router.use("/video", videoRouter);
router.use("/gallery", galleryRouter);

export default router;
