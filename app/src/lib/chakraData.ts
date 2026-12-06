export type ChakraId = 'root' | 'sacral' | 'solarPlexus' | 'heart' | 'throat' | 'thirdEye' | 'crown';

export type ChakraQuestion = { id: number; chakra: ChakraId; name: string; focus: string; prompt: string };
export type CrystalRecipe = { chakra: string; primary: string[]; supporting: string[]; harmonizer: string; wearing: string; cleansing: string };

export const chakraQuestions: ChakraQuestion[] = [
  { id: 1, chakra: 'root', name: '海底輪', focus: '安全感、生存與物質穩定、作息與體力', prompt: '最近的生活讓你感到安穩、有根、有足夠的體力嗎？' },
  { id: 2, chakra: 'sacral', name: '臍輪', focus: '情感流動、創造力、親密界線與愉悅感', prompt: '你能自然感受情緒、享受生活，也保有舒服的親密界線嗎？' },
  { id: 3, chakra: 'solarPlexus', name: '太陽神經叢', focus: '自信、行動力、決策與自我價值', prompt: '面對選擇與責任時，你相信自己能做出決定並採取行動嗎？' },
  { id: 4, chakra: 'heart', name: '心輪', focus: '愛與接納、情緒釋放、人際寬恕與同理', prompt: '你能接納自己的感受，也能在關係中給予與接受支持嗎？' },
  { id: 5, chakra: 'throat', name: '喉輪', focus: '真實表達、溝通順暢、說出需求與界線', prompt: '你能清楚說出真實想法、需求與界線，而不過度壓抑自己嗎？' },
  { id: 6, chakra: 'thirdEye', name: '眉心輪', focus: '直覺力、洞察方向、專注清晰與思緒沉澱', prompt: '你的思緒是否清晰，能在雜訊中辨認直覺與真正重要的方向？' },
  { id: 7, chakra: 'crown', name: '頂輪', focus: '靈性連結、內在平靜、宏觀視野與放下執念', prompt: '你能留出安靜空間，感受更大的視野並放下無法控制的事嗎？' },
];

export const chakraRecipes: Record<ChakraId, CrystalRecipe> = {
  root: { chakra: '海底輪', primary: ['黑碧璽', '紅石榴'], supporting: ['煙水晶', '紅玉髓'], harmonizer: '白水晶與 14K 包金隔珠', wearing: '適合在需要安定、建立規律或面對現實責任時佩戴。', cleansing: '每週以月光或乾燥晶簇靜置，避免長時間浸水。' },
  sacral: { chakra: '臍輪', primary: ['橙方解石', '紅玉髓'], supporting: ['月光石', '太陽石'], harmonizer: '白水晶與 925 純銀隔珠', wearing: '適合創作、表達感受或重新找回愉悅節奏時佩戴。', cleansing: '以柔和月光或聲音淨化，讓水晶自然休息。' },
  solarPlexus: { chakra: '太陽神經叢', primary: ['黃水晶', '虎眼石'], supporting: ['黃鐵礦', '太陽石'], harmonizer: '白水晶與 14K 包金隔珠', wearing: '適合在需要做決定、承擔責任或重建自信時佩戴。', cleansing: '日間短時間曬光即可，避免高溫與長時間曝曬。' },
  heart: { chakra: '心輪', primary: ['粉晶', '摩根石', '菱錳礦'], supporting: ['綠東陵', '葡萄石'], harmonizer: '白水晶與 925 純銀隔珠', wearing: '適合關係修復、自我接納與情緒需要溫柔流動時佩戴。', cleansing: '以月光、晶簇或香氣淨化，避免碰撞與化學用品。' },
  throat: { chakra: '喉輪', primary: ['海藍寶', '藍紋瑪瑙'], supporting: ['青金石', '天河石'], harmonizer: '白水晶與 925 純銀隔珠', wearing: '適合溝通、談判或練習說出真實需求時佩戴。', cleansing: '以清水快速沖洗後擦乾，或使用月光與晶簇。' },
  thirdEye: { chakra: '眉心輪', primary: ['紫水晶', '青金石'], supporting: ['拉長石', '螢石'], harmonizer: '白水晶與 925 純銀隔珠', wearing: '適合整理思緒、閱讀、冥想與需要辨識方向時佩戴。', cleansing: '置於陰涼晶簇上休息，避免強光與潮濕。' },
  crown: { chakra: '頂輪', primary: ['白水晶', '透石膏'], supporting: ['紫水晶', '月光石'], harmonizer: '白水晶與 14K 包金隔珠', wearing: '適合靜心、冥想與需要拉高視野時短時間佩戴。', cleansing: '以月光或聲音淨化，配戴後讓自己回到踏實的日常。' },
};
