// npm run crear-usuario: crea un usuario desde la terminal. Hace falta para el primero,
// porque registrar usuarios desde la API exige haber iniciado sesión.
import readline from 'readline';
import * as bcrypt from 'bcrypt';
import { sequelize } from '../config/db';
import User from '../models/Users';
import { validarCredenciales } from '../utils/credenciales';

const preguntar = (texto: string, oculto = false): Promise<string> =>
    new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
        rl.question(texto, (respuesta) => {
            rl.close();
            if (oculto) process.stdout.write('\n');
            resolve(respuesta);
        });
        // La pregunta ya se mostró: desde acá no se repite en pantalla lo que se escribe.
        if (oculto) (rl as any)._writeToOutput = () => {};
    });

const crear = async () => {
    if (!process.stdin.isTTY) {
        throw new Error('Este comando se ejecuta a mano, en una terminal.');
    }

    const username = (await preguntar('Usuario: ')).trim();
    const password = await preguntar('Contraseña (no se ve al escribir): ', true);
    const repetida = await preguntar('Repetir contraseña: ', true);

    if (password !== repetida) throw new Error('Las contraseñas no coinciden.');
    const error = validarCredenciales(username, password);
    if (error) throw new Error(error);
    if (await User.findOne({ where: { username } })) throw new Error('Ese usuario ya existe.');

    await User.create({ username, password: await bcrypt.hash(password, 10) });
    console.log(`Usuario "${username}" creado.`);
};

crear()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => sequelize.close());
