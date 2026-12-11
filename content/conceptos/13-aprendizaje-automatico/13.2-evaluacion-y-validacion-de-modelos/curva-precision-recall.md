---
id: curva-precision-recall
titulo: Curva precisión-recall
titulo_en: Precision-recall curve
alias:
  - curva PR
  - curva de precisión y exhaustividad
modulo: 13
submodulo: '13.2'
orden: 9
nivel: basico
prerrequisitos:
  - precision
  - sensibilidad-o-recall
relaciones:
  - tipo: contrasta
    id: curva-roc
etiquetas:
  - precisión
  - sensibilidad
  - clases desbalanceadas
  - umbral
  - detección de eventos raros
resumen: >
  Curva de la precisión contra la sensibilidad para todos los umbrales. Con positivos raros muestra lo que
  la curva ROC esconde: cuántas de las alertas son ciertas a cada nivel de detección.
formula: 't \mapsto \big(R(t), P(t)\big), \qquad R(t) = \frac{VP(t)}{VP(t) + FN(t)}, \quad P(t) = \frac{VP(t)}{VP(t) + FP(t)}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: precision
    vista: pr
    valores:
      umbral: 1.5
      separacion: 2
      prevalencia: 0.05
      n: 2000
    casos:
      - nombre: 'Defectos raros en una línea'
        descripcion: 'Con 5 % de piezas defectuosas, la precisión cae rápido al pedir más sensibilidad: detectar casi todo cuesta muchas falsas alarmas.'
        valores: {umbral: 1.5, separacion: 2, prevalencia: 0.05, n: 2000}
      - nombre: 'Defectos frecuentes'
        descripcion: 'Con 40 % de defectuosas y el mismo modelo, la curva queda mucho más alta: la precisión depende de la proporción de positivos.'
        valores: {umbral: 1.5, separacion: 2, prevalencia: 0.4, n: 2000}
      - nombre: 'Mejor modelo'
        descripcion: 'Con separación 3.5 la precisión se mantiene alta hasta sensibilidades grandes incluso con 5 % de defectuosas.'
        valores: {umbral: 2, separacion: 3.5, prevalencia: 0.05, n: 2000}
referencias:
  - clave: murphy
  - clave: james-isl
publicado: true
---

## Intuición

Una fábrica inspecciona piezas con una cámara y un modelo que puntúa cada pieza según qué tan probable es que tenga un defecto. Solo el 5 % de las piezas es defectuosa. Cada pieza marcada se revisa a mano, así que importan dos cosas: cuántos defectos se detectan y cuántas de las revisiones son en vano. La curva precisión-recall muestra exactamente ese compromiso para todos los umbrales.

Cada punto de la curva es un umbral: su coordenada horizontal es la sensibilidad, la fracción de defectos encontrados, y la vertical es la precisión, la fracción de piezas marcadas que sí tenían defecto. Al bajar el umbral se encuentran más defectos y, en general, cada nueva alerta es menos confiable, así que la curva baja hacia la derecha.

Su ventaja frente a la curva ROC aparece con positivos raros. La ROC usa la tasa de falsos positivos, que es pequeña aunque haya muchas falsas alarmas en números absolutos, porque se divide entre la enorme cantidad de negativos. La precisión, en cambio, compara las falsas alarmas con los aciertos, y por eso revela el costo real de cada nivel de detección.

## Definición

:::definicion[Curva precisión-recall]
Para cada umbral $t$ con al menos un positivo predicho, sean $R(t) = VP(t)/(VP(t) + FN(t))$ la sensibilidad y $P(t) = VP(t)/(VP(t) + FP(t))$ la precisión. La **curva precisión-recall** es el conjunto de puntos $\big(R(t), P(t)\big)$ al recorrer los umbrales de mayor a menor.
:::

La línea de referencia es la precisión de marcar todo, igual a la proporción de positivos $\pi$: un clasificador sin información tiene, en promedio, precisión $\pi$ a cualquier nivel de sensibilidad.

:::nota[Qué representa cada elemento]
- Eje horizontal = fracción de piezas defectuosas encontradas.
- Eje vertical = fracción de piezas marcadas que de verdad tienen defecto.
- Línea punteada = la precisión de revisar todas las piezas, la proporción de defectuosas.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** mueve el punto negro; bajarlo aumenta la sensibilidad y suele bajar la precisión.
- **$\pi$, proporción de positivos:** si disminuye, toda la curva baja, aunque el modelo sea el mismo.
- **$d$, separación:** si aumenta, la curva se acerca a la esquina superior derecha.
:::

:::nota[Qué significa cada símbolo]
- $R(t)$: sensibilidad o recall con umbral $t$; $P(t)$: precisión.
- $VP$, $FP$, $FN$: verdaderos positivos, falsos positivos y falsos negativos; $\pi$: proporción de positivos.
:::

## Cómo usar la visualización

La pestaña "Curva precisión-recall" muestra la curva del modelo en naranja, la línea punteada de la proporción de positivos y el punto negro del umbral actual, con la precisión promedio escrita. La pestaña de puntuaciones muestra el umbral sobre los histogramas, y la tabla de abajo, las cuentas. La pestaña de la curva ROC permite comparar con la misma configuración.

Baja el umbral y observa cómo el punto avanza a la derecha y cae. Carga los defectos frecuentes y compara la altura de la curva. Abre la curva ROC con los defectos raros y observa que se ve mucho mejor de lo que indica la precisión.

## Ejemplo

Ocho piezas tienen puntuaciones $0.9$, $0.8$, $0.7$, $0.6$, $0.55$, $0.4$, $0.3$ y $0.1$; las defectuosas son la primera, la segunda, la cuarta y la sexta.

1. Umbral $0.9$: se marca una pieza, defectuosa. $R = 1/4 = 0.25$ y $P = 1$.
2. Umbral $0.8$: dos marcadas, ambas defectuosas. $R = 0.5$, $P = 1$. Umbral $0.7$: tres marcadas, dos defectuosas. $R = 0.5$, $P \approx 0.667$.
3. Umbral $0.6$: $R = 0.75$, $P = 3/4 = 0.75$. Umbral $0.55$: $R = 0.75$, $P = 3/5 = 0.6$.
4. Umbral $0.4$: se encuentran las cuatro defectuosas con seis marcadas: $R = 1$, $P \approx 0.667$. Con los dos umbrales restantes, $P$ baja a $4/7$ y $4/8$.
5. Al final, marcando todo, $P = 0.5$, la proporción de defectuosas. La curva subió y bajó: la precisión no es monótona en el umbral.

:::figura[Defectos frecuentes: con 40 % de piezas defectuosas y el mismo modelo, toda la curva queda más alta que con 5 %.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
vista: pr
valores:
  umbral: 1.5
  separacion: 2
  prevalencia: 0.4
  n: 2000
```
:::

## Propiedades

- **Depende de la prevalencia:** a diferencia de la ROC, cambia con la proporción de positivos.
- **Referencia horizontal:** un clasificador sin información queda, en promedio, en la altura $\pi$.
- **No monótona:** la precisión puede subir y bajar al mover el umbral, así que la curva empírica puede zigzaguear.
- **Ignora los verdaderos negativos:** útil cuando los negativos son muchísimos y poco interesantes.
- **Interpolación:** unir puntos de la curva con rectas sobreestima el área; por eso su resumen se calcula con escalones.

:::figura[La misma configuración en la curva ROC: con 5 % de positivos la ROC se ve bien aunque la precisión del panel sea modesta.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
vista: roc
valores:
  umbral: 1.5
  separacion: 2
  prevalencia: 0.05
  n: 2000
```
:::

## Errores comunes

- **Comparar curvas de conjuntos con distinta prevalencia.** Una curva más baja puede deberse a que los positivos son más raros, no a un peor modelo.
- **Unir los puntos con rectas.** La interpolación lineal en este espacio no corresponde a ningún clasificador y exagera el área.
- **Olvidar la línea de referencia.** Una precisión de 0.3 es muy buena si la proporción de positivos es 0.01 y muy mala si es 0.25.
- **Leerla al revés.** El eje horizontal es la sensibilidad y el vertical la precisión.

:::figura[Mejor modelo: con separación 3.5 la precisión se mantiene alta hasta sensibilidades grandes, aun con 5 % de defectuosas.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: ap
vista: pr
valores:
  umbral: 2
  separacion: 3.5
  prevalencia: 0.05
  n: 2000
```
:::

## Conexiones

Grafica la [[precision]] contra la [[sensibilidad-o-recall|sensibilidad]] para cada umbral de la [[matriz-de-confusion]], y se contrasta con la [[curva-roc]], que no depende de la prevalencia. Su resumen es la [[precision-promedio]], y cada uno de sus puntos tiene un valor de [[f1-y-f-beta|F1]]. La dependencia de la prevalencia es el [[teorema-de-bayes]] aplicado a la precisión.

## Formulario

:::formula[Coordenadas]
$$
R(t) = \frac{VP(t)}{VP(t) + FN(t)}, \qquad P(t) = \frac{VP(t)}{VP(t) + FP(t)}
$$

- $t$: umbral; $VP$, $FP$, $FN$: cuentas de la matriz de confusión con ese umbral.
:::

:::formula[Referencia sin información]
$$
P_{\text{azar}} = \pi
$$

- $\pi$: proporción de positivos; es la precisión de marcar todos los casos.
:::

:::formula[Precisión con sensibilidad y especificidad]
$$
P = \frac{\pi R}{\pi R + (1 - \pi)(1 - E)}
$$

- $E$: especificidad; muestra por qué la curva baja cuando $\pi$ es pequeño.
:::
