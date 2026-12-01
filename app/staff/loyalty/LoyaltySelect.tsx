'use client';
import { useState } from 'react';
import EditorSelect from '../accessories/EditorSelect';
import styles from './loyalty.module.css';
export default function LoyaltySelect({name,label,defaultValue,options}:{name:string;label:string;defaultValue:string;options:{value:string;label:string}[]}) {
 const [value,setValue]=useState(defaultValue);
 return <div className={styles.formField}><span>{label}</span><input type="hidden" name={name} value={value}/><EditorSelect label={label} value={value} options={options} onChange={setValue}/></div>;
}
