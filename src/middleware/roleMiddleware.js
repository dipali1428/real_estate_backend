export const requireAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ message: "Access denied. Admin only." });
  }
  next();
};

export const requireUnlistedAdmin = (req, res, next) => {
  console.log('RequireUnlistedAdmin middleware - user role:', req.user?.role, '| full user:', JSON.stringify(req.user));
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (req.user.role !== "UNLISTEDADMIN" && req.user.role !== "ADMIN") {
    return res
      .status(403)
      .json({ message: "Access denied. Unlisted Admin only." });
  }

  next();
};

export const requireUnlistedUser = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (req.user.role !== "CUSTOMER") {
    return res
      .status(403)
      .json({ message: "Access denied. Unlisted User only." });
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

export const requireDsaAndRMAndCustomerAndBranch = (req, res, next) => {
  if (req.user.role !== "DSA" && req.user.role !== "RM" && req.user.role !== "CUSTOMER" && req.user.role !== "BRANCH") {
    return res.status(403).json({ message: "Access denied. DSA, RM, Customer or Branch only." });
  }
  next();
};

export const requireDsaAndBranchAndCustomer = (req, res, next) => {
  if (req.user.role !== "DSA" && req.user.role !== "BRANCH" && req.user.role !== "CUSTOMER") {
    return res.status(403).json({ message: "Access denied. DSA, Branch or Customer only." });
  }
  next();
};

export const requireDsaAndBranch = (req, res, next) => {
  if (req.user.role !== "DSA" && req.user.role !== "BRANCH") {
    return res.status(403).json({ message: "Access denied. DSA, Branch only." });
  }
  next();
};

export const requireDsaAndRM = (req, res, next) => {
  if (req.user.role !== "DSA" && req.user.role !== "RM") {
    return res.status(403).json({ message: "Access denied. DSA or RM only." });
  }
  next();
};

export const requireDsaAndRMAndBranch = (req, res, next) => {
  if (req.user.role !== "DSA" && req.user.role !== "RM" && req.user.role !== "BRANCH") {
    return res.status(403).json({ message: "Access denied. DSA, RM or Branch only." });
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

export const requireAdminAndDirector = (req, res, next) => {
  if (req.user.role !== "ADMIN" && req.user.role !== "DIRECTOR") {
    return res
      .status(403)
      .json({ message: "Access denied. Admin and Director only." });
  }
  next();
};

export const requiredAccounts = (req, res, next) => {
  if (req.user.role !== "ACCOUNTS") {
    return res
      .status(403)
      .json({ message: "Access denied. Accounts only." });
  }
  next();


};

export const requiredAdminAccounts = (req, res, next) => {
  if (req.user.role !== "ADMIN" && req.user.role !== "ACCOUNTS" && req.user.role !== "DSA") {
    return res
      .status(403)
      .json({ message: "Access denied. Admin or Accounts only." });
  }
  next();
};

export const requiredAdminAndRM = (req, res, next) => {
  if (req.user.role !== "ADMIN" && req.user.role !== "RM") {
    return res
      .status(403)
      .json({ message: "Access denied. Admin or RM only." });
  }
  next();
};

export const requiredBranch = (req, res, next) => {
  if (req.user.role !== "BRANCH") {
    return res.status(403).json({ message: "Access denied. Admin only." });
  }
  next();
};