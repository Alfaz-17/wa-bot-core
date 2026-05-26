import { initAuthCreds, BufferJSON } from '@whiskeysockets/baileys';

export const usePostgresAuthState = async (pool, tableName = 'whatsapp_auth') => {
    // Ensure table exists
    await pool.query(`
        CREATE TABLE IF NOT EXISTS ${tableName} (
            id VARCHAR(255) PRIMARY KEY,
            value TEXT NOT NULL
        )
    `);

    const readData = async (id) => {
        try {
            const res = await pool.query(`SELECT value FROM ${tableName} WHERE id = $1`, [id]);
            if (res.rows.length > 0) {
                return JSON.parse(res.rows[0].value, BufferJSON.reviver);
            }
            return null;
        } catch (error) {
            return null;
        }
    };
    
    const writeData = async (data, id) => {
        try {
            const value = JSON.stringify(data, BufferJSON.replacer);
            await pool.query(`
                INSERT INTO ${tableName} (id, value) 
                VALUES ($1, $2)
                ON CONFLICT (id) DO UPDATE SET value = EXCLUDED.value
            `, [id, value]);
        } catch (error) {
            console.error('Postgres write error:', error);
        }
    };

    const removeData = async (id) => {
        try {
            await pool.query(`DELETE FROM ${tableName} WHERE id = $1`, [id]);
        } catch (_a) {}
    };

    const creds = (await readData('creds')) || initAuthCreds();

    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const data = {};
                    await Promise.all(ids.map(async (id) => {
                        let value = await readData(`${type}-${id}`);
                        if (type === 'app-state-sync-key' && value) {
                            value = initAuthCreds().appStateSyncKeyShare;
                            value = await readData(`${type}-${id}`); 
                        }
                        if (value) {
                            data[id] = value;
                        }
                    }));
                    return data;
                },
                set: async (data) => {
                    const tasks = [];
                    for (const category in data) {
                        for (const id in data[category]) {
                            const value = data[category][id];
                            const key = `${category}-${id}`;
                            tasks.push(value ? writeData(value, key) : removeData(key));
                        }
                    }
                    await Promise.all(tasks);
                }
            }
        },
        saveCreds: () => {
            return writeData(creds, 'creds');
        }
    };
};
