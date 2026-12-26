/**
 * The film before the footer on Home. STOCK FOR NOW: replace every clip with Up North's own footage (docs/07-content-status.md).
 * Six clips from Pexels, free for business use and with no credit asked (https://www.pexels.com/license/). They play from Pexels' own address.
 * `from` and `play` are seconds of the clip, `rate` slows it, `focus` keeps the walker in view on a phone.
 */
const at = 'https://videos.pexels.com/video-files/';
export const film = {
  stock: true,
  clips: [
    { what: 'A trekker with a red pack on a high trail, Nepal', by: '8Percent Media', page: 'https://www.pexels.com/video/33059723/', wide: `${at}33059723/14091037_1918_1080_60fps.mp4`, small: `${at}33059723/14091036_1278_720_60fps.mp4`, from: 0.4, play: 4.6, rate: 0.75, focus: '30% 50%' },
    { what: 'Cloud over forested slopes', by: 'Vijay Kothare', page: 'https://www.pexels.com/video/30152886/', wide: `${at}30152886/12929642_1920_1080_30fps.mp4`, small: `${at}30152886/12929641_1280_720_30fps.mp4`, from: 0, play: 4.1, rate: 0.75, focus: '66% 50%' },
    { what: 'A walker crossing snow', by: 'NiAksh Prit', page: 'https://www.pexels.com/video/40292939/', wide: `${at}40292939/17211185_1920_1080_30fps.mp4`, small: `${at}40292939/17211181_1280_720_30fps.mp4`, from: 0, play: 5.6, rate: 1, focus: '50% 50%' },
    { what: 'A high valley under snow peaks', by: 'Prince Tuhin', page: 'https://www.pexels.com/video/38591978/', wide: `${at}38591978/16390981_1920_1080_25fps.mp4`, small: `${at}38591978/16390978_1280_720_25fps.mp4`, from: 0, play: 6, rate: 1, focus: '50% 50%' },
    { what: 'Porters on the way to Everest base camp', by: 'Span Dan', page: 'https://www.pexels.com/video/13402251/', wide: `${at}13402251/13402251-hd_1920_1080_25fps.mp4`, small: `${at}13402251/13402251-hd_1280_720_25fps.mp4`, from: 0, play: 6, rate: 1, focus: '26% 50%' },
    { what: 'Snow peaks at first light', by: 'Roshan Bhatt', page: 'https://www.pexels.com/video/38537768/', wide: `${at}38537768/16367798_1920_1080_30fps.mp4`, small: `${at}38537768/16367797_1280_720_30fps.mp4`, from: 0, play: 6, rate: 1, focus: '50% 50%' },
  ],
  facts: ['One group, no strangers added', 'One team, start to finish', 'Our own base camp at 1,650 m', 'Only places we know well'],
};
