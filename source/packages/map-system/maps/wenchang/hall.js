export function buildHallEntrance(panel) {
  panel(.42,.08,.61,.98,'#e9e1d0',.04);
  panel(.445,.19,.585,.89,'#506b7a',.045);
  panel(.435,.03,.595,.185,'#424e50',.048);
  for(let j=1;j<8;j++)panel(.441+j*.018,.19,.446+j*.018,.89,'#d5d0c6',.05);
  panel(.42,.87,.61,.94,'#eee4d0',.052);
}
