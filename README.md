# Serandians Origins

A 3D website and shop for **Serandians Origins (Pvt) Ltd**, a Sri Lankan company that makes traditional rice and homemade food.

The hills, barn and fields drawn on their rice packets become a place you can walk through. You scroll through the farm, turn the real products around in 3D, fill a basket and order on WhatsApp.

![The home page, with an elephant made of golden rice grains](docs/home.jpg)

## What is on the page

| | |
|---|---|
| ![A green rice box standing in a heap of red rice](docs/rice.jpg) | ![Pineapple jam and cashew mixture jars](docs/kitchen.jpg) |
| **Rice.** Pick one of three rices and drag to turn the box. | **Kitchen.** The jam and cashew jars in 3D. |
| ![A map of Sri Lanka made of rice grains](docs/map.jpg) | ![The basket with three products in it](docs/basket.jpg) |
| **Origin.** Press a town to see what comes from it. | **Shop.** 10 products, a basket and WhatsApp ordering. |

- About 7,000 rice grains form the elephant, pour around the rice box, then become the map. On the home page they move away from your mouse.
- After the first screen, the top bar becomes a rounded glass bar. A grain of rice shows which part of the page you are in.
- The page ends on the same farm at night. Rice pours out of the moon and writes the name in the sky. Move the mouse or a finger through it.
- It works on phone, tablet and computer screen sizes.
- It works with a keyboard, and keeps still if a visitor has asked their device for less motion.
- If a device cannot show 3D, visitors see normal product photos and can still order.

![The end of the page: the farm at night, with SERANDIANS written in rice grains](docs/night.jpg)

<img src="docs/phone.jpg" alt="The home page on a phone" width="260">

## The loading screen

![The loading screen: the front of the packet, with rice filling the round window](docs/loading.jpg)

The loading screen is the front of the rice packet. Rice falls into the round window as the site loads, up to 750g, the weight on the box. When it is full you go through the window, and the same grains fly out and build the elephant.

- The weight is real. It follows the size of each file as it arrives, then the setting up of the 3D. It always takes at least 3 seconds, so the pour can be enjoyed. Change `LEAST` in [`src/loader/packet.js`](src/loader/packet.js) to alter that.
- The rice falls in its own background thread, so it keeps moving while the page is busy. You can stir it with your mouse or finger.
- "Go straight to the shop" appears as soon as the shop works, so nobody has to wait for the 3D.
- After a refresh, it opens at the same place on the page.
- If the page cannot load, it says so and offers a "Try again" button.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/LokuBosilu/Serandians-Page.git
cd Serandians-Page
npm install
npm run build
npm start
```

Then open <http://localhost:4180>.

To use another port, set `PORT` before you start it.

### While you are changing the code

Run these in two terminals:

```bash
npm start
npm run dev
```

Then open <http://localhost:4181>. The page updates when you save a file.

## Change a product or price

1. Open [`shared/catalog.json`](shared/catalog.json).
2. Change the `price`, then save.
3. Run `npm run build`, then stop the site and run `npm start` again.

The shop, basket and order message all use this one file.

- Use `"price": null` to show "Price on request".
- Add `"closed": true` to stop people ordering something.

## How an order works

1. The buyer fills the basket and types a name, phone number and address.
2. The server checks the order and works out the total. It does not trust prices sent by the browser.
3. The site writes a WhatsApp message, and the buyer presses send in WhatsApp.

The server does not save buyers' details. There is no card payment: the delivery cost and payment are agreed on WhatsApp.

## Tests

```bash
npm test
```

This checks prices, orders and the server.

```bash
npm run e2e
```

This shops the site like a buyer would, on several screen sizes. It needs `npm start` running in another terminal, and Microsoft Edge or Google Chrome. It never sends a real order.

## Built with

- **React and TSX** for the page, basket and forms
- **Three.js** and custom shaders for the 3D world
- **Node.js and Express** for the server
- **HTML and CSS** for the layout
- **A Web Worker and canvas** for the falling rice on the loading screen
- **Vite** to build it, **Vitest** and **Playwright** to test it

## Where things are

| Folder | What is in it |
|---|---|
| `src/three` | The 3D farm, products and rice grains |
| `src/loader` | The loading screen |
| `src/ui` | Shop, basket and pop-ups |
| `src/App.tsx` | The page and its words |
| `src/style.css` | Colours, fonts and layout |
| `shared` | Products, prices and order rules |
| `server` | The Express server |
| `public` | Logo, photos and 3D textures |
| `scripts` | Turns original photos into web images |
| `tests` | All the tests |

`npm run assets` rebuilds the images from the original photos. Those photos are not in this repo, and you do not need them to run the site.

## Still to do

- Put the site online. It needs a host that can run Node.js.
- Add the real delivery, refund and privacy pages.
- Test on real phones and in Safari and Firefox.

## Logo and photos

The Serandians name, logo, packaging and photos belong to Serandians Origins (Pvt) Ltd. Please do not reuse them without their permission.
