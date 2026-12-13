module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Zod 4 dùng cú pháp `export * as ns from`, Metro cần plugin này để biên dịch.
  plugins: ['@babel/plugin-transform-export-namespace-from'],
};
