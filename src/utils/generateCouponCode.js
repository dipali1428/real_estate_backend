export const generateCouponCode = (prefix) => {
    const hex = Math.random().toString(16).substring(2, 8).toUpperCase();
    return `${prefix}${hex}`;
};