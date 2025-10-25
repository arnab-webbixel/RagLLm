import os from 'os';

// Utility to get local IPv4 addresses (excluding internal ones like 127.0.0.1)
 const getLocalIPAddresses = (): string[] => {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];

  for (const name of Object.keys(interfaces)) {
    const ifaceList = interfaces[name];

    if (!ifaceList) continue;

    for (const iface of ifaceList) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }

  return addresses;
};

export const logServerAddresses = (port: number | string) => {
  console.log(`🚀 Server running on:`);
  console.log(`   → Local:   http://localhost:${port}`);

  const localIPs = getLocalIPAddresses();
  localIPs.forEach(ip => {
    console.log(`   → Network: http://${ip}:${port}`);
  });
};

