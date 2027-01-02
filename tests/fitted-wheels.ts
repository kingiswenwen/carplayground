// Tires with an unobstructed view of the road between disc and rim.
export const backedWheels = new Set([
  'CAR323', 'CAR325', 'CAR326', 'CAR327', 'CAR332', 'CAR335', 'CAR336', 'CAR338', 'CAR346', 'CAR348', 'CAR349',
  'CAR208', 'CAR214', 'CAR270', 'CAR307', 'CAR309', 'CAR312', 'CAR313', 'CAR315', 'CAR316', 'CAR318',
  'CAR242', 'CAR248', 'CAR250', 'CAR269', 'CAR272', 'CAR278', 'CAR311',
  'CAR314', 'CAR317', 'CAR319', 'CAR321', 'CAR328', 'CAR330', 'CAR341',
  'CAR225', 'CAR231', 'CAR245', 'CAR257', 'CAR264', 'CAR277', 'CAR310', 'CAR329', 'CAR331', 'CAR337',
  'CAR30', 'CAR120', 'CAR149', 'CAR160', 'CAR165', 'CAR222', 'CAR267', 'CAR305', 'CAR306', 'CAR333',
]);

// Check the same catalog cars for both simplification and axle attachment.
export const fittedWheels = new Set([
  'CAR26', 'CAR60', 'CAR65', 'CAR85', 'CAR98', 'CAR99', 'CAR140', 'CAR216', 'CAR217', 'CAR219',
  ...backedWheels,
]);
