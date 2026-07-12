(async () => {
  try {
    const base = 'http://localhost:3000';
    const email = `testuser_${Date.now()}@example.com`;
    const password = 'TestPass123!';

    console.log('1) Signup user ->', email);
    let res = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', email, password, roleId: 2 })
    });
    const signup = await res.json().catch(() => null);
    console.log('signup status=', res.status, 'body=', signup);

    console.log('\n2) Login user');
    res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const login = await res.json().catch(() => null);
    console.log('login status=', res.status, 'body=', login);

    const token = login && login.token;
    if (!token) {
      console.error('Login failed, aborting vehicle list test');
      process.exit(login ? 0 : 1);
    }

    console.log('\n3) GET /api/vehicles (authorized)');
    res = await fetch(`${base}/api/vehicles`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const vehicles = await res.json().catch(() => null);
    console.log('vehicles status=', res.status, 'body=', vehicles);

    console.log('\nAll tests finished');
    process.exit(0);
  } catch (e) {
    console.error('ERROR', e);
    process.exit(1);
  }
})();
