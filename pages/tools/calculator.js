Page({
  data: {
    display: '0',
    currentInput: '',
    operator: null,
    prevValue: null,
    waitingForOperand: false
  },

  onDigit(e) {
    const digit = e.currentTarget.dataset.digit;
    const { currentInput, waitingForOperand, display } = this.data;
    if (waitingForOperand) {
      this.setData({
        display: digit,
        currentInput: digit,
        waitingForOperand: false
      });
    } else {
      const newInput = currentInput === '0' ? digit : currentInput + digit;
      this.setData({
        display: newInput,
        currentInput: newInput
      });
    }
  },

  onDot() {
    const { currentInput, waitingForOperand } = this.data;
    if (waitingForOperand) {
      this.setData({
        display: '0.',
        currentInput: '0.',
        waitingForOperand: false
      });
      return;
    }
    if (currentInput.indexOf('.') === -1) {
      const newInput = currentInput + '.';
      this.setData({
        display: newInput,
        currentInput: newInput
      });
    }
  },

  onClear() {
    this.setData({
      display: '0',
      currentInput: '',
      operator: null,
      prevValue: null,
      waitingForOperand: false
    });
  },

  onDelete() {
    const { currentInput, display, waitingForOperand } = this.data;
    if (waitingForOperand) return;
    if (currentInput.length > 1) {
      const newInput = currentInput.slice(0, -1);
      this.setData({
        display: newInput,
        currentInput: newInput
      });
    } else {
      this.setData({
        display: '0',
        currentInput: ''
      });
    }
  },

  onPercent() {
    const { currentInput } = this.data;
    const val = parseFloat(currentInput);
    const result = val / 100;
    this.setData({
      display: String(result),
      currentInput: String(result)
    });
  },

  onOperator(e) {
    const op = e.currentTarget.dataset.op;
    const { currentInput, prevValue, operator } = this.data;
    const inputValue = parseFloat(currentInput || '0');

    if (prevValue === null) {
      this.setData({
        prevValue: inputValue,
        operator: op,
        waitingForOperand: true
      });
    } else if (operator) {
      const result = this.calculate(prevValue, inputValue, operator);
      this.setData({
        display: String(result),
        currentInput: String(result),
        prevValue: result,
        operator: op,
        waitingForOperand: true
      });
    } else {
      this.setData({
        prevValue: inputValue,
        operator: op,
        waitingForOperand: true
      });
    }
  },

  onEquals() {
    const { currentInput, prevValue, operator } = this.data;
    const inputValue = parseFloat(currentInput || '0');
    if (operator && prevValue !== null) {
      const result = this.calculate(prevValue, inputValue, operator);
      this.setData({
        display: String(result),
        currentInput: String(result),
        prevValue: null,
        operator: null,
        waitingForOperand: false
      });
    }
  },

  calculate(a, b, op) {
    switch (op) {
      case '+': return a + b;
      case '−': return a - b;
      case '×': return a * b;
      case '÷': return b !== 0 ? a / b : '错误';
      default: return b;
    }
  }
});