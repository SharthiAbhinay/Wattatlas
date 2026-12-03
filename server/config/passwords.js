// bcrypt cost for every password hash. passport.js uses the same cost for its
// timing guard, so a wrong username takes as long to reject as a wrong password.
export const BCRYPT_ROUNDS = 12;
