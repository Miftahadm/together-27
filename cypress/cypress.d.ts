declare function describe(name: string, fn: () => void): void;
declare function beforeEach(fn: () => void): void;
declare function it(name: string, fn: () => void): void;

interface CypressChainable {
  should(chainer: string): CypressChainable;
  click(): CypressChainable;
  type(text: string): CypressChainable;
  clear(): CypressChainable;
}

declare const cy: {
  visit(url: string): CypressChainable;
  contains(text: string): CypressChainable;
  get(selector: string): CypressChainable;
};
