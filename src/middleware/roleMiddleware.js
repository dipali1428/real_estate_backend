export const requireAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ message: "Access denied. Admin only." });
  }
  next();
};

export const requireAdminAndHR = (req, res, next) => {
  if (req.user.role !== "ADMIN" && req.user.role !== "HR") {
    return res
      .status(403)
      .json({ message: "Access denied. Admin or HR only." });
  }
  next();
};

export const requireDsa = (req, res, next) => {
  if (req.user.role !== "DSA") {
    return res.status(403).json({ message: "Access denied. DSA only." });
  }
  next();
};

export const requireDsaAndCustomer = (req, res, next) => {
  if (req.user.role !== "DSA" && req.user.role !== "CUSTOMER") {
    return res.status(403).json({ message: "Access denied. DSA or Customer only." });
  }
  next();
};

export const requireDept = (req, res, next) => {
  if (req.user.role !== "DEPARTMENTHEAD") {
    return res
      .status(403)
      .json({ message: "Access denied. Department Head only." });
  }
  next();
};
