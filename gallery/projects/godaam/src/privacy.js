// The one place that hides buying prices from staff.
// Every answer the server sends goes through hidePricesFromStaff, so no screen can forget to do it.

const OWNER_ONLY_FIELDS = ['costPrice', 'costPerUnit', 'stockValue'];

function hidePricesFromStaff(user, payload) {
  if (user && user.role === 'owner') {
    return payload;
  }
  return removeOwnerOnlyFields(payload);
}

function removeOwnerOnlyFields(value) {
  if (Array.isArray(value)) {
    return value.map(removeOwnerOnlyFields);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  const cleaned = {};
  for (const [key, innerValue] of Object.entries(value)) {
    if (!OWNER_ONLY_FIELDS.includes(key)) {
      cleaned[key] = removeOwnerOnlyFields(innerValue);
    }
  }
  return cleaned;
}

module.exports = { hidePricesFromStaff };
