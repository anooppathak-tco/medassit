sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MessageItem",  
	'sap/m/MessageView',  
	'sap/m/Bar',
	'sap/m/Title'
],
function (Controller,JSONModel,Dialog,Button,MessageItem,MessageView,Bar,Title) {
    "use strict";

    return Controller.extend("com.tco.medassist.controller.View1", {
        onInit: function () {
            debugger;
            this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            this._isErr = [];
            this.isUpdate = false;
			
			this.errorMsg = [];
            this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();

			var oModelConfig = new JSONModel({
                "visible":false
            });
			oView.setModel(oModelConfig, "configMdl"); 
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl"); 
            

			var oModelDocs = new JSONModel();
			oView.setModel(oModelDocs, "docMdl");  
            var oModel = new JSONModel();
			this.getView().setModel(oModel, "initiator");

            var that = this;
			this.oBusy.open();
			this.getOwnerComponent().getModel().read("/EmployeeEntitySet('0000000')", {
				success: function(oData) {
					that.oBusy.close();
					that.getView().getModel("initiator").setData(oData);    
                    var formMdl = oView.getModel("formMdl");                
					formMdl.setProperty("/Pernr",oData.Pernr);          
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				}
			});
            this.getOwnerComponent().getModel().read("/FormSet", {                
				success: function(oData) {
					that.oBusy.close();
					var initModel = that.getView().getModel("initiator");   
                    if (oData.results.length === 0) {
                        return;
                    }          
					initModel.setProperty("/Pernr",oData.results[0].Pernr);             
					initModel.setProperty("/Ename",oData.results[0].EmployeeName);             
					initModel.setProperty("/Kostl",oData.results[0].Kostl);     
                    that.getView().byId("reqTypeSel").setSelectedKey(oData.results[0].Type);
                    var wfID = Number(oData.results[0].WfId);
                    
                    that.getOwnerComponent().getModel().read("/FormSet('" + wfID + "')", {
                        urlParameters: {
                            "$expand": "FormDocsSet"
                        },
                        success: function(oData) {
                            that.oBusy.close();
                            debugger;


                            var oMdl = that.getView().getModel("formMdl");
                            oMdl.setData(oData);  
                            oMdl.setProperty("/FormDocsSet",oMdl.getProperty("/FormDocsSet/results"));
                            that.isUpdate = true;
                            that.generateDocForm();       
                        },
                        error: function(oErr) {
                            that.oBusy.close();
                        }
                    });
                    //that.generateDocForm();        
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				}
			});
            
            this.getOwnerComponent().getModel().read("/AttachTypesSet", {
				success: function(oData) {
                    that.oBusy.close();
					oView.getModel("docMdl").setData(oData.results);
				},
				error: function() {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				}
			});
        },    
        onChangeReqType:function(oEvt){
            this.getView().getModel("configMdl").setProperty("/visible",true);
            var applKey = oEvt.getSource().getSelectedKey();
            var applText = oEvt.getSource().getSelectedItem().getText();
            this.getView().getModel("formMdl").setProperty("/Type",applKey);            
            if (this.isUpdate == false) {
                this.generateDocForm();;
            }
        }, 
        
        handleFilePress: function(oEvt){
            var sMdl = oEvt.getSource().getModel("formMdl");  
            const parts =  oEvt.getSource().getId().split("_");
            const pathInp = "/FormDocsSet/" + parts[1];
            var oObj = sMdl.getObject(pathInp);
            var sEntityKey = "Id='" + encodeURIComponent(oObj.Id) + 
                                "',AttType='" + encodeURIComponent(oObj.AttType) + "'";
            var sPath = this.getView().getModel().sServiceUrl + "/FormDocsSet(" + sEntityKey + ")/$value";
            sap.m.URLHelper.redirect(sPath,true);
        },
        onChangeFile: function(oEvt){
            oEvt.getSource().setValueState("None");
            var sId = oEvt.getSource().getId();
            const parts =  sId.split("_");
            const pathInpUpdate = "/FormDocsSet/" + parts[1] + "/Updated";
            oEvt.getSource().getModel("formMdl").setProperty(pathInpUpdate,true);
        },
        generateDocForm: function(){
            var that = this;
            var oView = this.getView(); 
            var docUplodList = oView.byId("documentForm");
            docUplodList.destroyContent();
            this.fileUploadArray = [];
            this.fileToCheckArray = [];     
            this.fileUploadArrayChange = [];   
            this._isErr = [];
            var docData = oView.getModel("docMdl").getData();
            
            var itemArray = [];
            var formMdl = oView.getModel("formMdl");
            if (that.isUpdate) {               
                itemArray = formMdl.getProperty("/FormDocsSet");
                this.getView().getModel("configMdl").setProperty("/visible",true);
                itemArray.forEach((element,index) => {               
                    var oLabel = new sap.m.Label({text:element.Name,required:element.Required});
                    var oLink = new sap.m.Link(
                        {
                            id:"fLink_" + index,
                            text:element.FileName,
                            press: this.handleFilePress.bind(this)
                        }
                    );                                         
                    // itemArray.push({"CreaDate":"2024-01-01T00:01:01"});
                    // formMdl.setProperty("/FormDocsSet/"+ index +"/AttType",element.Id);
                    var oFileUploader = new sap.ui.unified.FileUploader(
                        {
                            id:"fUploader_" + index,
                            name:element.AttType,
                            uploadUrl: "/sap/opu/odata/sap/ZESS040_MED_SRV/FormDocsSet",  
                            useMultipart:false,                          
                            change:that.onChangeFile.bind(that)
                        }   
                    );
                    this.fileUploadArrayChange.push(oFileUploader);                     
                    docUplodList.addContent(oLabel);                    
                    docUplodList.addContent(oFileUploader);                   
                    docUplodList.addContent(oLink);  
                    
                });
            } 
            else 
            {              
                formMdl.setProperty("/FormDocsSet",itemArray);
                // Display elements dynamically for upload documents
                docData.forEach((element,index) => {                    
                        itemArray.push({"CreaDate":"2024-01-01T00:01:01"});
                        formMdl.setProperty("/FormDocsSet/"+ index +"/AttType",element.Id);
                        var oLabel = new sap.m.Label({text:element.Name,required:element.Required});
                        var oFileUploader = new sap.ui.unified.FileUploader(
                            {
                                id:"fUploader_" + index,
                                name:element.Id,
                                uploadUrl: "/sap/opu/odata/sap/ZESS040_MED_SRV/FormDocsSet",                            
                                change:that.onChangeFile.bind(that)
                            }   
                        );
                        this.fileUploadArray.push(oFileUploader);
                        if (element.Required) {
                            this.fileToCheckArray.push(oFileUploader);
                        }                    
                        docUplodList.addContent(oLabel);                    
                        docUplodList.addContent(oFileUploader); 
                    
                });
            }
        },
        onUploadChangedFile: function(docId){
            var id = docId;       
            var oView = this.getView();
            this.fileUploadArrayChange.forEach(oFileUploaderObj => {
                
                oFileUploaderObj.removeAllHeaderParameters();
                // Header Token
                var oCustomerHeaderToken = new sap.ui.unified.FileUploaderParameter({
                    name: "x-csrf-token",
                    value: this.getView().getModel().getSecurityToken()
                });

                oFileUploaderObj.addHeaderParameter(oCustomerHeaderToken);
                oFileUploaderObj.setSendXHR(true);

                var slugValue = id+ "|" + oFileUploaderObj.getValue() + "|" + oFileUploaderObj.getName(); 
                slugValue = encodeURIComponent(slugValue);
                var oCustomerHeaderSlug = new sap.ui.unified.FileUploaderParameter({
                    name: "slug",
                    value: slugValue
                });                        
                oFileUploaderObj.addHeaderParameter(oCustomerHeaderSlug);
                oFileUploaderObj.upload();
            });

        },        
        onUploadAllFile: function(docId){
            var id = docId;       
            var oView = this.getView();
            this.fileUploadArray.forEach(oFileUploaderObj => {
                
                //oFileUploaderObj.removeAllHeaderParameters();
                // Header Token
                debugger;
                oFileUploaderObj.setUseMultipart(false);
                var oCustomerHeaderToken = new sap.ui.unified.FileUploaderParameter({
                    name: "x-csrf-token",
                    value: this.getView().getModel().getSecurityToken()
                });

                oFileUploaderObj.addHeaderParameter(oCustomerHeaderToken);

                var slugValue = id+ "|" + oFileUploaderObj.getValue() + "|" + oFileUploaderObj.getName(); 
                slugValue = encodeURIComponent(slugValue);
                var oCustomerHeaderSlug = new sap.ui.unified.FileUploaderParameter({
                    name: "slug",
                    value: slugValue
                });                        
                oFileUploaderObj.addHeaderParameter(oCustomerHeaderSlug);
                oFileUploaderObj.setSendXHR(true);
                oFileUploaderObj.upload();
            });

        },
        
        validateDocs: function(){
            var isErr = false;
            var oView = this.getView();
            var index = 0;
            var sId = 0;
            var oFileArray = this.fileToCheckArray;
            oFileArray.forEach((element) => {       
                if(!element.getValue()){
                        element.setValueState("Error");
                        isErr = true;
                }
            });
            return isErr;
        },
        onSubmitPress: function(){
          //  this.collectUploadItems();
            var isErr = this.validateDocs();
            if(isErr){
                sap.m.MessageToast.show(this._oBundle.getText("correctErrors"));
                return;
            }
            var formMdl = this.getView().getModel("formMdl");
            var formData = formMdl.getData();
            formData.UserAction = "S";
            if (this.isUpdate) {
                formData.UserAction = "R";
            } else {
                formData.UserAction = "S";
            }
			var that = this;
			that.oBusy.open();

            
			this.getView().getModel().create("/FormSet", formData, {
				success: function(oData) {
                    debugger;
                    that.oBusy.close();
                    if (that.isUpdate) {
                        that.onUploadChangedFile(oData.Id);
                    } else {
                        that.onUploadAllFile(oData.Id);
                    }
                    sap.m.MessageBox.show(that._oBundle.getText("submitSuccess", oData.Id), {
                        icon: sap.m.MessageBox.Icon.SUCCESS,
                        title: "Success",
                        actions: [sap.m.MessageBox.Action.OK],
                        onClose: function(oAction) {
                            if (sap.m.MessageBox.Action.OK === oAction) {
                                that.oBusy.close();
                                var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                                oCrossAppNavigator.toExternal({
                                    target: {
                                        shellHash: "#Shell-home"
                                    }
                                });
                            }
                        }
                    });
					// everything is OK 
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				},
				async: true, // execute async request to not stuck the main thread
				urlParameters: {} // send URL parameters if required 
			});
        },
        handleUploadComplete: function(oEvent) {
			var sResponse = oEvent.getParameter("response");
			if (sResponse) {
				var sMsg = "";
				var m = /^\[(\d\d\d)\]:(.*)$/.exec(sResponse);
				if (m[1] == "200") {
					sMsg = "Return Code: " + m[1] + "\n" + m[2] + "(Upload Success)";
					oEvent.getSource().setValue("");
				} else {
					sMsg = "Return Code: " + m[1] + "\n" + m[2] + "(Upload Error)";
				}

				sap.m.MessageToast.show(sMsg);
			}
		},
        makeErrMsg:function(oErr){

            var errText = JSON.parse(oErr.responseText).error.message.value;            
            this.errorMsg.push({"type":"Error","title":errText});
            this.oBusy.close();
            this.displayErrMsg();
        },
		displayErrMsg: function(oEvt){
			var that = this;
				var oMessageTemplate = new MessageItem({
				type: '{type}',
				title: '{title}',
				description: '{description}',
				subtitle: '{subtitle}'
			});
			

			var oModel = new JSONModel();

			oModel.setData(this.errorMsg);

			this.oMessageView = new MessageView({
				showDetailsPageHeader: false,
				
				items: {
					path: "/",
					template: oMessageTemplate
				}
			});




			this.oMessageView.setModel(oModel);
			this.oDialog = new Dialog({
				resizable: true,
				content: this.oMessageView,
				state: 'Error',
				beginButton: new Button({
					press: function () {
						this.getParent().close();
						that.errorMsg = [];
					},
					text: this._oBundle.getText("Close")
				}),
				customHeader: new Bar({
					contentMiddle: [
						new Title({
							text: this._oBundle.getText("Error")
						})
					]
				}),
				contentHeight: "30%",
				contentWidth: "30%",
				verticalScrolling: false
			});
			
			this.oDialog.open();
		}
    });
});
