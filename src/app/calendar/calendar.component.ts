import {Component, ViewChild, AfterViewInit} from "@angular/core";
import {DayPilot, DayPilotCalendarComponent, DayPilotModule} from "@daypilot/daypilot-lite-angular";
import {DataService} from "./data.service";
import {forkJoin} from "rxjs";

@Component({
  selector: 'calendar-component',
  template: `<daypilot-calendar [config]="config" #calendar></daypilot-calendar>`,
  imports: [DayPilotModule],
  providers: [DataService],
  styles: [``]
})
export class CalendarComponent implements AfterViewInit {

  @ViewChild("calendar")
  calendar!: DayPilotCalendarComponent;

  config: DayPilot.CalendarConfig = {
    viewType: "Resources",
    headerHeight: 100,
    startDate: "2026-09-01",
    contextMenu: new DayPilot.Menu({
      items: [
        {
          text: "Edit...",
          onClick: async args => {
            const data = args.source.data;
            const modal = await DayPilot.Modal.prompt("Edit event text:", data.text);

            const calendar = this.calendar.control;
            if (modal.canceled) {
              return;
            }

            data.text = modal.result;
            calendar.events.update(data);
          }
        },
        {
          text: "Delete",
          onClick: args => {
            this.calendar.control.events.remove(args.source);
          }
        }
      ]
    }),

   onTimeRangeSelected: async args => {
  const form = [
    { name: "Navn", id: "name", value: "Navn: " },
    { name: "Starttid", id: "start", type: "datetime" },
    { name: "Sluttid", id: "end", type: "datetime" },
    { name: "Rute", id: "route" }
  ];

  const modal = await DayPilot.Modal.form(form);

  const calendar = this.calendar.control;
  calendar.clearSelection();

  if (!modal.result) {
    // Brugeren trykkede Cancel
    return;
  }

  // Sammensæt tekst med linjeskift
  const text = `${modal.result.name}\n${modal.result.start} - ${modal.result.end}\n${modal.result.route}`;

  calendar.events.add({
    start: args.start,
    end: args.end,
    id: DayPilot.guid(),
    text: text,
    resource: args.resource,
    tags: {
      name: modal.result.name,
      start: modal.result.start,
      end: modal.result.end,
      route: modal.result.route
    }
  });
},
    // ⬆️ ÆNDRET DEL

    onBeforeHeaderRender: args => {
      const data = args.column.data;
      const header = args.header;
      header.verticalAlignment = "top";
      if (data.tags.image) {
        args.header.areas = [
          {
            left: "calc(50% - 30px)",
            bottom: 10,
            height: 60,
            width: 60,
            image: data.tags.image,
            style: "border-radius: 40px; overflow: hidden; border: 3px solid #fff;"
          }
        ];
      }
    },
    onBeforeEventRender: args => {
      args.data.areas = [
        {
          top: 3,
          right: 3,
          width: 24,
          height: 24,
          action: "ContextMenu",
          padding: 2,
          symbol: "/icons/daypilot.svg#threedots-h",
          cssClass: "event-menu",
          toolTip: "Menu"
        }
      ];
    }
  };

  constructor(private ds: DataService) {
  }

  ngAfterViewInit(): void {
    const from = new DayPilot.Date(this.config.startDate);
    const to = from.addDays(1);

    forkJoin([
      this.ds.getResources(),
      this.ds.getEvents(from, to)
    ]).subscribe(data => {
        const options = {
          columns: data[0],
          events: data[1]
        };
        this.calendar.control.update(options);
    });
  }

}
