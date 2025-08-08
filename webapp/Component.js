/**
 * eslint-disable @sap/ui5-jsdocs/no-jsdoc
 */

sap.ui.define([
        "sap/ui/core/UIComponent",
        "sap/ui/Device",
        "com/tco/medassist/model/models",
        "sap/ui/model/odata/v2/ODataModel"
    ],
    function (UIComponent, Device, models,ODataModel) {
        "use strict";

        return UIComponent.extend("com.tco.medassist.Component", {
            metadata: {
                manifest: "json"
            },

            /**
             * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
             * @public
             * @override
             */
            init: function () {
                // call the base component's init function
                UIComponent.prototype.init.apply(this, arguments);

                // enable routing
                this.getRouter().initialize();
                var that = this;
                try{
                    var oUrlService = sap.ushell.Container.getService("URLParsing"),
                        oHash = oUrlService.parseShellHash(window.location.hash);
                    if (oHash && oHash.params && oHash.params.Id && !!oHash.params.Id[0]) {
                        this.getRouter().navTo("approve", { 
                            Id: oHash.params.Id[0]
                        });
                    } 
                    else{
                        var that = this;
                        if(oHash.action == "manage"){
                            this.getRouter().navTo("admin");
                        }
                        // this.getModel().read("/PendingItemsSet", {
                        //     success: function(oData) {
                        //         //that.oBusy.close();
                        //         if(oData.results.length){
                        //             var oRouter = that.getRouter();
                        //             oRouter.navTo("rectify",{ Id : oData.results[0].WfId });
                                    
                        //         }
                        //     },
                        //     error: function() {
                        //         debugger;
                        //         that.oBusy.close();
                        //     }
                        // });
                    }
                }
                catch(err)
                {
                    debugger;
                }
            }
        });
    }
);