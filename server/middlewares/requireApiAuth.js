export const requireApiAuth = (req, res, next) => {
  const auth = req.auth();

  if (!auth || !auth.userId) {
    return res.status(401).json({
      error: "AUTH_INVALID",
      message: "Unauthorized",
    });
  }

  next();
};
