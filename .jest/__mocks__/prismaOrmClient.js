export const and = (...conditions) => ({ type: "and", conditions });
export const or = (...conditions) => ({ type: "or", conditions });
export const not = (condition) => ({ type: "not", condition });
