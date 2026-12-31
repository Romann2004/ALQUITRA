import { CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model } from 'sequelize';
import { sequelize } from '../config/db';

// Listas de opciones para los trajes. El traje guarda el nombre (no el id), y la base
// garantiza que ese nombre exista (ver migración 002).

export class Categoria extends Model<InferAttributes<Categoria>, InferCreationAttributes<Categoria>> {
    declare id: CreationOptional<number>;
    declare nombre: string;
    declare activo: CreationOptional<boolean>;
}

export class Color extends Model<InferAttributes<Color>, InferCreationAttributes<Color>> {
    declare id: CreationOptional<number>;
    declare nombre: string;
    declare hex: CreationOptional<string>;
    declare activo: CreationOptional<boolean>;
}

const id = { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true };
const nombre = { type: DataTypes.STRING(50), allowNull: false, unique: true };
const activo = { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true };

Categoria.init({ id: { ...id }, nombre: { ...nombre }, activo: { ...activo } }, { sequelize, tableName: 'categorias' });

Color.init({
    id: { ...id },
    nombre: { ...nombre },
    hex: { type: DataTypes.STRING(7), allowNull: false, defaultValue: '#cccccc' },
    activo: { ...activo },
}, { sequelize, tableName: 'colores' });
