---
id: desbalance-de-clases
titulo: Desbalance de clases
titulo_en: Class imbalance
alias:
  - clases desbalanceadas
  - clase minoritaria
  - imbalanced data
modulo: 12
submodulo: '12.4'
orden: 1
nivel: intermedio
prerrequisitos:
  - metricas-de-negocio-vs-metricas-del-modelo
etiquetas:
  - clasificación
  - desbalance
  - métricas
  - clase minoritaria
resumen: >
  Hay desbalance de clases cuando una categoría de la respuesta es mucho más rara que las otras. La exactitud se
  vuelve engañosa y los modelos tienden a ignorar la clase rara, que suele ser la que interesa.
formula: '\text{exactitud}_{\text{trivial}} = 1 - \pi'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: desbalance
    proporcion: 0.05
referencias:
  - clave: james-isl
  - clave: murphy
publicado: true
---

## Intuición

En un banco, dos de cada cien transacciones con tarjeta son fraudulentas. Un sistema que declare "legítima" a todas las transacciones acierta el 98 % de las veces y no detecta un solo fraude. Esa es la trampa del **desbalance de clases**: cuando una clase es muy rara, acertar casi siempre es fácil y no significa nada.

El problema no está solo en cómo se mide. Al ajustar un modelo, cada error cuenta lo mismo, y hay cincuenta veces más transacciones legítimas que fraudes; al modelo le conviene acomodar su frontera para no equivocarse con las legítimas, aunque eso deje pasar la mayoría de los fraudes. La frontera queda metida en la nube de la clase rara. Atender el desbalance requiere tres cosas: medir con métricas que miren a la clase rara (sensibilidad, precisión, exactitud balanceada), decidir cuánto vale cada tipo de error, y, si hace falta, cambiar el entrenamiento con remuestreo o pesos.

## Definición

:::definicion[Desbalance de clases]
Un problema de clasificación binaria tiene **desbalance de clases** cuando la proporción de la clase positiva, $\pi = P(Y = 1)$, está lejos de $1/2$; en la práctica se habla de desbalance cuando $\pi$ es menor que 0.1 o 0.2. El clasificador trivial que siempre predice la clase mayoritaria tiene

$$
\text{exactitud}_{\text{trivial}} = 1 - \pi, \qquad \text{sensibilidad}_{\text{trivial}} = 0.
$$

Una métrica que no se deja engañar por el desbalance es la **exactitud balanceada**:

$$
\text{EB} = \frac{1}{2}\left(\frac{VP}{VP + FN} + \frac{VN}{VN + FP}\right).
$$
:::

:::nota[Qué significa cada símbolo]
- $Y$: clase de una observación; $Y = 1$ es la clase positiva, la minoritaria.
- $\pi$: proporción de positivos.
- $VP, FP, FN, VN$: conteos de la matriz de confusión.
- $\frac{VP}{VP + FN}$: sensibilidad, la proporción de positivos detectados.
- $\frac{VN}{VN + FP}$: especificidad, la proporción de negativos reconocidos.
- $\text{EB}$: exactitud balanceada; vale $0.5$ para el clasificador trivial.
:::

## Cómo usar la visualización

Cada punto gris es una transacción legítima y cada punto de color, un fraude, descritos por dos variables. Al reproducir, las transacciones de entrenamiento se van agregando y una regresión logística se reajusta; la línea continua es su frontera. Las lecturas, calculadas con una muestra de prueba aparte, comparan la exactitud del modelo con la de decir siempre "negativo", y muestran la sensibilidad, la precisión y la exactitud balanceada.

Experimentos sugeridos: bajar la proporción de fraudes a 0.02 y comparar la exactitud del modelo con la de decir siempre negativo; subirla a 0.5 y observar que la frontera se coloca entre las dos nubes y la sensibilidad sube.

## Ejemplo

De 1000 transacciones, 20 son fraudes ($\pi = 0.02$).

1. Clasificador trivial: exactitud $980/1000 = 0.98$, sensibilidad $0$, exactitud balanceada $(0 + 1)/2 = 0.5$.
2. Un modelo detecta 8 fraudes y da 5 falsas alarmas: $VP = 8$, $FN = 12$, $FP = 5$, $VN = 975$.
3. Exactitud: $(8 + 975)/1000 = 0.983$, apenas mejor que la trivial.
4. Sensibilidad: $8/20 = 0.4$; precisión: $8/13 = 0.615$.
5. Exactitud balanceada: $(0.4 + 975/980)/2 = (0.4 + 0.995)/2 = 0.697$.

La exactitud casi no distingue al modelo del trivial; la sensibilidad y la exactitud balanceada sí.

:::figura[Con 2 % de fraudes, la frontera se mete en la nube de fraudes: la exactitud (0.989) apenas supera la de decir siempre negativo (0.980), y casi un tercio de los fraudes pasa sin detectarse.]{componente="DatasetProblemsViz"}
```yaml
modo: desbalance
proporcion: 0.02
```
:::

## Propiedades

- **$1 - \pi$ es la referencia que hay que superar.** Es la exactitud del clasificador trivial; un modelo puede quedar por debajo, pero entonces es peor que no usar modelo, y con $\pi$ pequeño el margen para mejorarla es mínimo.
- **El modelo ajustado sin cambios favorece a la mayoritaria.** Minimizar errores totales empuja la frontera hacia la clase rara.

:::figura[Con clases equilibradas, la frontera queda a la mitad entre las dos nubes y la sensibilidad es alta.]{componente="DatasetProblemsViz"}
```yaml
modo: desbalance
proporcion: 0.5
```
:::

- **Cuanto más separables las clases, menor el daño.** Si las clases casi no se traslapan, incluso con desbalance la frontera encuentra a la minoritaria.

:::figura[Con 5 % de fraudes pero clases muy separadas, el modelo detecta la mayoría de los fraudes a pesar del desbalance.]{componente="DatasetProblemsViz"}
```yaml
modo: desbalance
proporcion: 0.05
separacion: 3.8
```
:::

## Errores comunes

- **Reportar la exactitud como medida principal.** Con 2 % de positivos, una exactitud de 98 % no dice nada; se reportan sensibilidad, precisión o la exactitud balanceada.
- **Remuestrear antes de separar la prueba.** Si los datos de prueba se balancean o contienen copias de entrenamiento, la evaluación deja de representar la realidad.
- **Usar el umbral de 0.5 por costumbre.** Con clases raras, el umbral adecuado depende de los costos; mover el umbral es a menudo más simple que remuestrear.

:::figura[Error de confiar en la exactitud: con 1 % de positivos, el modelo casi no detecta ninguno y aun así su exactitud ronda 0.99.]{componente="DatasetProblemsViz"}
```yaml
modo: desbalance
proporcion: 0.01
separacion: 1.8
```
:::

## Conexiones

Las métricas vienen de las [[pruebas-diagnosticas]] y de [[metricas-de-negocio-vs-metricas-del-modelo]], donde el umbral se elige por el valor de cada error. Las respuestas al desbalance son el [[submuestreo-y-sobremuestreo]], el [[smote]] y los [[pesos-de-clase]]. La proporción de positivos es la tasa base de la [[tasa-base-y-falacia-de-la-tasa-base]], y la [[particion-estratificada]] asegura que la clase rara aparezca en cada partición.

## Formulario

:::formula[Exactitud del clasificador trivial]
$$
\text{exactitud}_{\text{trivial}} = 1 - \pi
$$

- $\pi$: proporción de la clase minoritaria.
:::

:::formula[Exactitud balanceada]
$$
\text{EB} = \frac{1}{2}\left(\frac{VP}{VP + FN} + \frac{VN}{VN + FP}\right)
$$

- $VP, FP, FN, VN$: conteos de la matriz de confusión.
:::
