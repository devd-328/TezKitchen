import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import demoPoster from '../../docs/demo.png';
import manager from '../../docs/manager.png';
import { FoodArt } from '../components/food-art.tsx';
import header from '../components/header.module.css';
import welcome from '../components/welcome.module.css';
import { HOME } from '../lib/roles.ts';
import { pageUser } from '../server/page.ts';
import { ingredients, menu, recipes } from '../server/sample-data.ts';
import { Branch } from './branch.tsx';
import styles from './landing.module.css';

const CODE = 'https://github.com/devd-328/TezKitchen';

/** The branch on this page starts with order A-014 from the receipt above it. */
const ITEMS = ['crispy', 'wings', 'fries', 'soft'];
const items = menu.filter(({ id }) => ITEMS.includes(id)).map((item) => ({ ...item, contents: null, isAvailable: true }));
const stock = ingredients
  .filter(([id]) => items.some((item) => id in recipes[item.id]))
  .map(([ingredientId, name, unit, quantity, lowStockLevel]) => ({ ingredientId, name, unit, quantity, lowStockLevel }));

/** The landing page, for anyone who is not logged in. */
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
              <a href="#try" className={styles.main}>
                Try it yourself
              </a>
              <a href="#demo">Watch the demo</a>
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

        <section id="try" className={styles.try}>
          <h2>Now run the branch yourself</h2>
          <p>A-014 is waiting in the kitchen. Cook it and take the next order. Then switch the internet off and keep selling.</p>
          <Branch items={items} stock={stock} recipes={recipes} />
        </section>

        <section className={styles.trouble}>
          <h2>What it does when things go wrong</h2>
          <dl>
            <div>
              <dt>Two cashiers sell the last bun at the same moment</dt>
              <dd>
                The stock check and the change are one step in the database, so only one order gets it. The other cashier
                sees what is short.
              </dd>
            </div>
            <div>
              <dt>The connection drops while an order is being sent</dt>
              <dd>
                The order has its own ID from the start. The counter sends it again, and the server recognises it instead
                of saving it twice.
              </dd>
            </div>
            <div>
              <dt>The cashier cancels just as the cook starts</dt>
              <dd>The first tap wins, and the other person is told.</dd>
            </div>
          </dl>
        </section>

        <section id="demo" className={styles.demo}>
          <h2>See the real app</h2>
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
          <figure>
            <Image
              src={manager}
              alt="The manager page, with sales today, sales by hour, low stock, best sellers and flagged orders"
              sizes="(max-width: 1160px) 100vw, 1120px"
            />
            <figcaption>The manager’s page after a day of made-up orders.</figcaption>
          </figure>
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
        <a href="https://www.linkedin.com/in/dev-das-webdev/">Ask for a login on LinkedIn</a>
        <a href={CODE}>See the code</a>
        <Link href="/login">Log in</Link>
      </footer>
    </>
  );
}
