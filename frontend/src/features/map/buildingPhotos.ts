import stamp from './buildingPhotos/stamp.jpg';
import iribe from './buildingPhotos/iribe.jpg';
import hornbake from './buildingPhotos/hornbake.jpg';
import kim from './buildingPhotos/kim.jpg';
import clarice from './buildingPhotos/clarice.jpg';
import mckeldin from './buildingPhotos/mckeldin.jpg';

export const buildingPhotos = new Map([
  ['Stamp Student Union', {
    src: stamp, artist: 'Bgervais', license: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:UMD_Stamp.JPG',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
  }],
  ['Iribe Center', {
    src: iribe, artist: 'Blacktupelo', license: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Iribe_Center_UMD_College_Park_MD.jpg',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  }],
  ['Hornbake Library', {
    src: hornbake, artist: 'User:Tomf688', license: 'CC BY-SA 2.5',
    source: 'https://commons.wikimedia.org/wiki/File:Hornbake_Library,_main_entrance,_August_21,_2006.jpg',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.5',
  }],
  ['Jeong H. Kim Engineering Building', {
    src: kim, artist: 'thisisbossi from Washington, DC, USA', license: 'CC BY-SA 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:2010_02_03_-_0866-0868_-_College_Park_-_Jeong_H_Kim_Engineering_Bldg_(4342883632).jpg',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
  }],
  ['Clarice Smith Performing Arts Center', {
    src: clarice, artist: 'Bpaulh (talk)', license: 'Public domain',
    source: 'https://commons.wikimedia.org/wiki/File:Clarice_Smith_Performing_Arts_Center.jpg',
    licenseUrl: '',
  }],
  ['McKeldin Library', {
    src: mckeldin, artist: 'Blacktupelo', license: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:McKeldin_Library_Mall_University_Maryland_College_Park.jpg',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  }],
]);
