// Run every test in Turkey's time zone so date logic is checked against
// the zone the app is built for.
module.exports = async () => {
  process.env.TZ = 'Europe/Istanbul';
};
