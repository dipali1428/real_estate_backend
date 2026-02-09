// import jwt from 'jsonwebtoken';

// const unlistedAuth = (roles = []) => {
//   return (req, res, next) => {
//     try {
//       const authHeader = req.headers.authorization;
//       if (!authHeader) return res.status(401).json({ message: 'Token missing' });

//       const token = authHeader.split(' ')[1];
//       const decoded = jwt.verify(token, process.env.JWT_SECRET);

//       if (roles.length && !roles.includes(decoded.role)) {
//         return res.status(403).json({ message: 'Access denied' });
//       }

//       req.user = decoded; // { id, role }
//       next();
//     } catch (err) {
//       res.status(401).json({ message: 'Invalid token' });
//     }
//   };
// };

// export default unlistedAuth;
