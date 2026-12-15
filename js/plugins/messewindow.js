(() => {

Window_Message.prototype.numVisibleRows = function() {
    return 3;
};

Window_Message.prototype.windowHeight = function() {
    return this.fittingHeight(3);
};

Window_Message.prototype.updatePlacement = function() {
    this._positionType = $gameMessage.positionType();
    this.y = this._positionType * (Graphics.boxHeight - this.height) / 2;
    this.height = this.windowHeight();
};

})();