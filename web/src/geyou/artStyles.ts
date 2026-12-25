export const styles = ['中式雅韵','花园时光','影棚肖像','江南水乡'];
export const styleCovers = ['courtyard','garden','studio','canal'].map(
  name => './style-covers/'+name+'.png'
);
// 静态站没有图像编辑服务，保留失败和重试流程，绝不用样片替代成片。
export async function prepared(_src:string){return false}
export function resultPhoto(_style:number):string{throw Error('艺术照暂未生成')}
