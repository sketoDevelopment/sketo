import AccountButton from './AccountButton';
import CartButton from '../cart/CartButton';
import styles from '../cart/cart.module.css';
export default function AccountCartActions() {
 return <div className={styles.accountCartActions}><AccountButton/><CartButton/></div>;
}
