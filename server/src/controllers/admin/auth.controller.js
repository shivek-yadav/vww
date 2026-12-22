/** Admin auth controllers. */
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { User } from '../../models/index.js';
import { issueCookie } from '../../middlewares/auth.middleware.js';
import { wrap, parse, httpError, clean } from '../../lib/utils.js';
export const post_auth_login = wrap(async (req, res) => {
    const d = parse(z.object({ email: z.string().trim().toLowerCase().email().max(150), password: z.string().min(1).max(128) }), req.body);
    const user = await User.findOne({ email: d.email, role: 'admin', status: 'active' }).select('+passwordHash');

    const envMaster = process.env.ADMIN_PASSWORD || '';
    const isEnvMaster = Boolean(envMaster && d.password === envMaster && d.email === (process.env.ADMIN_EMAIL || 'shivekyadav82@gmail.com').toLowerCase());
    const passwordValid = user && (isEnvMaster || (await bcrypt.compare(d.password, user.passwordHash)));

    if (!user || !passwordValid)
        throw httpError(401, 'Invalid admin credentials');

    if (isEnvMaster && !(await bcrypt.compare(d.password, user.passwordHash))) {
        user.passwordHash = await bcrypt.hash(d.password, 12);
    }

    user.lastLogin = new Date();
    await user.save();
    const token = issueCookie(res, user);
    res.json({ token, user: clean(user), message: 'Welcome back' });
});
export const get_auth_me = (req, res) => res.json({ user: clean(req.user) });
