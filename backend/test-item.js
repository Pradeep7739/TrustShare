async function test() {
  try {
    const regRes = await fetch('http://localhost:5000/api/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test ' + Date.now(),
        email: 'test' + Date.now() + '@test.com',
        password: 'password',
        college: 'Test College',
      })
    });
    const regData = await regRes.json();
    console.log('Register response:', regData);
    const token = regData.token;
    if (!token) return console.log('No token returned');
    
    const itemRes = await fetch('http://localhost:5000/api/items', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      },
      body: JSON.stringify({
        title: 'Test',
        description: 'Test',
        category: 'Electronics',
        pricePerDay: 10,
        depositAmount: 10,
        images: [],
      })
    });
    
    console.log('Item created successfully:', await itemRes.json());
  } catch (err) {
    console.error('Error:', err);
  }
}
test();
