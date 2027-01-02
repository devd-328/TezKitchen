import Link from 'next/link';
import { redirect } from 'next/navigation';
import demoPoster from '../../docs/demo.png';
import { FoodArt } from '../components/food-art.tsx';
import header from '../components/header.module.css';
import welcome from '../components/welcome.module.css';
import { HOME } from '../lib/roles.ts';
import { pageUser } from '../server/page.ts';
import styles from './landing.module.css';

const CODE = 'https://github.com/devd-328/TezKitchen';

/** What the order in the pictures takes from stock: 2 Crispy Burgers and 1 Fries, by the sample recipes. */
const USED = [
  ['Buns', '−2'],
  ['Chicken fillets', '−2'],
  ['Mayo', '−40 g'],
  ['Lettuce', '−30 g'],
  ['Potatoes', '−120 g'],
];

/** The landing page. It follows one order down the page, from the counter to the kitchen to the stock. */
export default async function Home() {
  const user = await pageUser();
  if (user) redirect(HOME[user.role]);
  return (
    <>
      <header className={header.header}>
        <div className={header.brand}>
          <strong>TezKitchen</strong>
          <span lang="ur">تیز کچن</span>
        </div>
        <Link href="/login">Log in</Link>
      </header>
      <main>
        <section className={`${styles.band} ${styles.counter}`}>
          <div className={styles.text}>
            <h1>Take the order. The kitchen already has it.</h1>
            <p>TezKitchen runs the counter, the kitchen screen and the stock for fast food branches in Pakistan.</p>
            <div className={styles.actions}>
              <a href="#demo" className={styles.main}>
                Watch the demo
              </a>
              <a href={CODE}>See the code</a>
            </div>
          </div>
          <div
            className={styles.receipt}
            role="img"
            aria-label="Receipt for order A-014: 2 Crispy Burgers without onions and 1 Fries, Rs 1,350. Cash Rs 2,000, change Rs 650."
          >
            <div className={styles.paper}>
              <p className={styles.number}>A-014</p>
              <p>Lahore, Counter A</p>
              <div className={styles.item}>
                <FoodArt id="crispy" />
                <span>
                  2 Crispy Burger
                  <small>No onions</small>
                </span>
                <span>Rs 1,100</span>
              </div>
              <div className={styles.item}>
                <FoodArt id="fries" />
                <span>1 Fries</span>
                <span>Rs 250</span>
              </div>
              <div className={styles.total}>
                <span>Total</span>
                <strong>Rs 1,350</strong>
                <span>Cash</span>
                <span>Rs 2,000</span>
                <span>Change</span>
                <span>Rs 650</span>
              </div>
            </div>
            <div className={welcome.torn} />
          </div>
        </section>

        <section className={`${styles.band} ${styles.kitchen}`}>
          <div className={styles.text}>
            <h2>A second later, the cook sees it</h2>
            <p>
              Nobody shouts and nobody refreshes. The oldest order comes first, notes stand out in English or Urdu, and an
              order that waits 10 minutes turns red.
            </p>
          </div>
          <div
            className={styles.ticket}
            role="img"
            aria-label="Kitchen ticket for the same order, A-014. It is new, and its button says Start preparing."
          >
            <div className={styles.strip}>
              <span>New</span>
              <span>Just now</span>
            </div>
            <p className={styles.number}>A-014</p>
            <p>
              <b>2</b>Crispy Burger
              <strong>No onions</strong>
            </p>
            <p>
              <b>1</b>Fries
            </p>
            <div className={styles.start}>Start preparing</div>
          </div>
        </section>

        <section className={styles.band}>
          <div className={styles.text}>
            <h2>The stock has already gone down</h2>
            <p>
              Every item has a recipe, so each sale takes the right amount of each ingredient. The manager gets a warning
              while there is still time to order more.
            </p>
          </div>
          <table className={styles.stock}>
            <caption>Taken from stock for A-014</caption>
            <tbody>
              {USED.map(([name, amount]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={`${styles.band} ${styles.offline}`}>
          <div className={styles.text}>
            <h2>Internet down? Keep selling.</h2>
            <p>
              The counter saves orders on the device and still prints receipts. When the connection is back, it sends each
              order once, even if the first try was cut off halfway.
            </p>
          </div>
          <div role="img" aria-label="The counter while offline, with 3 orders waiting to sync">
            <div className={styles.banner}>Offline. 3 orders waiting to sync.</div>
            <div className={styles.waiting}>
              <span>A-015</span>
              <span>A-016</span>
              <span>A-017</span>
            </div>
          </div>
        </section>

        <section id="demo" className={styles.demo}>
          <h2>See it working</h2>
          <p>102 seconds, with captions and no sound. You don’t need a login to watch.</p>
          <video
            controls
            playsInline
            preload="none"
            poster={demoPoster.src}
            width={demoPoster.width}
            height={demoPoster.height}
            src="/demo.mp4"
            aria-label="Demo of TezKitchen"
          />
        </section>

        <section className={styles.roles}>
          <h2>Everyone gets their own screen</h2>
          <dl>
            <div>
              <dt>Cashier</dt>
              <dd>Takes orders, works out the change and prints the receipt.</dd>
            </div>
            <div>
              <dt>Kitchen</dt>
              <dd>Sees what to cook next and marks it ready.</dd>
            </div>
            <div>
              <dt>Manager</dt>
              <dd>Follows the day’s sales, enters deliveries and takes items off the menu.</dd>
            </div>
            <div>
              <dt>Head office</dt>
              <dd>Compares sales and low stock across all branches.</dd>
            </div>
          </dl>
        </section>
      </main>
      <footer className={styles.footer}>
        <p>A portfolio project by Dev Das. The restaurant and its data are made up.</p>
        <a href={CODE}>See the code</a>
        <Link href="/login">Log in</Link>
      </footer>
    </>
  );
}
