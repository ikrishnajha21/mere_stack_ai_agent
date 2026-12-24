const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "NIGHT SHIELD backend is operational.",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),

    
  });
};

module.exports = { getHealth };

// new Date().toLocaleString("en-IN", {
//   timeZone: "Asia/Kolkata"
// }); 




