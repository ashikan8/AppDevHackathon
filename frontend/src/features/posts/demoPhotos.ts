import pizzaPhoto from './images/demo-pizza.webp';
import bakeryPhoto from './images/demo-bakery.webp';

const demoPhotos = {
  'demo-1': { src: pizzaPhoto, alt: 'Illustrative photo of a pizza in a takeout box' },
  'demo-2': { src: bakeryPhoto, alt: 'Illustrative photo of an assortment of bagels and pastries' },
};

export function demoPhotoFor(id: string) {
  return id === 'demo-1' || id === 'demo-2' ? demoPhotos[id] : undefined;
}
