---
id: curvas-de-ganancia-y-de-lift
titulo: Curvas de ganancia y de lift
titulo_en: Gain and lift charts
alias:
  - curva de ganancia acumulada
  - curva lift
  - curva de respuesta acumulada
modulo: 13
submodulo: '13.2'
orden: 23
nivel: basico
prerrequisitos:
  - umbral-de-decision
relaciones:
  - tipo: relacionado
    id: curva-roc
etiquetas:
  - campañas
  - mercadotecnia
  - priorización
  - ordenamiento
  - respuesta acumulada
resumen: >
  Curvas que muestran qué fracción de los positivos se alcanza al contactar la parte de mayor puntuación de
  una lista, y cuántas veces mejor es eso que contactar al azar.
formula: 'G(q) = \frac{\text{positivos en la fracción } q \text{ de mayor puntuación}}{\text{positivos totales}}, \qquad \text{lift}(q) = \frac{G(q)}{q}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: ganancia
    valores:
      fraccion: 0.2
      separacion: 1.5
      prevalencia: 0.1
    casos:
      - nombre: 'Campaña de ofertas por correo'
        descripcion: 'Con 10 % de clientes que compran, contactar al 20 % mejor puntuado alcanza a más de la mitad de los compradores.'
        valores: {fraccion: 0.2, separacion: 1.5, prevalencia: 0.1}
      - nombre: 'Lista sin modelo'
        descripcion: 'Sin separación la curva de ganancia sigue la diagonal y el lift ronda 1: contactar por puntuación es como contactar al azar.'
        valores: {fraccion: 0.2, separacion: 0, prevalencia: 0.1}
      - nombre: 'Muy pocos compradores'
        descripcion: 'Con 2 % de compradores el lift máximo posible es 50, y un buen modelo logra lifts muy altos en la parte alta de la lista.'
        valores: {fraccion: 0.05, separacion: 2, prevalencia: 0.02}
referencias:
  - clave: hastie-esl
  - clave: james-isl
publicado: true
---

## Intuición

Una tienda tiene un presupuesto para enviar ofertas impresas a una parte de sus clientes y quiere llegar a la mayor cantidad posible de compradores. Un modelo asigna a cada cliente una puntuación de probabilidad de compra. Si se ordena la lista por puntuación y se contacta desde arriba, ¿qué fracción de todos los compradores se alcanza con el 10 %, el 20 % o el 50 % del presupuesto? Esa es la curva de ganancia.

Si el modelo fuera inútil, contactar al 20 % de la lista alcanzaría al 20 % de los compradores: la curva de ganancia seguiría la diagonal. Un buen modelo concentra a los compradores arriba, así que con poco presupuesto se alcanza a muchos. El lift resume esa ventaja: divide la fracción de compradores alcanzada entre la fracción de la lista contactada. Un lift de 3 en el primer 10 % significa que esos clientes compran tres veces más que el promedio.

Estas curvas responden directamente la pregunta de negocio de cuánto se gana con cada nivel de esfuerzo, y por eso son comunes en mercadotecnia, cobranza y detección de fraude.

## Definición

:::definicion[Curva de ganancia y curva de lift]
Se ordenan los $n$ casos por puntuación de mayor a menor. Para una fracción $q \in (0, 1]$ de la lista, la **ganancia** es
$$
G(q) = \frac{\text{número de positivos entre los } \lceil q n \rceil \text{ primeros}}{\text{número total de positivos}},
$$
y el **lift** es $\text{lift}(q) = G(q)/q$. Un orden al azar da, en promedio, $G(q) = q$ y $\text{lift}(q) = 1$; el orden perfecto da $G(q) = \min(1, q/\pi)$, con $\pi$ la proporción de positivos.
:::

:::nota[Qué representa cada elemento]
- $q$ = la fracción de clientes a los que alcanza el presupuesto.
- $G(q)$ = la fracción de todos los compradores que se contacta.
- $\text{lift}(q)$ = cuántas veces más compradores que al azar hay en esa parte de la lista.
:::

:::nota[Qué hace cada parámetro]
- **$q$, fracción contactada:** si aumenta, la ganancia sube hacia 1 y el lift baja hacia 1.
- **$d$, separación:** si aumenta, la curva de ganancia se acerca a la del modelo perfecto.
- **$\pi$, proporción de positivos:** si disminuye, el lift máximo posible, $1/\pi$, crece.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de casos; $q$: fracción de la lista; $\lceil \cdot \rceil$: redondeo hacia arriba.
- $G(q)$: ganancia acumulada; $\text{lift}(q)$: lift; $\pi$: proporción de positivos.
:::

## Cómo usar la visualización

La pestaña de ganancia muestra la curva del modelo, la diagonal del azar y la curva del modelo perfecto; el punto negro marca la fracción contactada elegida. La pestaña de lift muestra el cociente entre la ganancia y la fracción, con la línea en 1 del azar. El panel da la ganancia, el lift y lo que lograría el modelo perfecto. La reproducción aumenta la fracción contactada.

Mueve la fracción contactada y lee cuántos compradores se alcanzan. Abre la curva de lift y observa que es máxima al principio de la lista. Baja la separación a 0 y compara con la diagonal.

## Ejemplo

Una tienda tiene 1000 clientes, de los cuales 100 comprarían.

1. El modelo ordena la lista y entre los 100 primeros, el 10 %, hay 40 compradores: $G(0.1) = 40/100 = 0.4$.
2. Lift en el 10 %: $0.4/0.1 = 4$; esos clientes compran cuatro veces más que el promedio.
3. Entre los 200 primeros hay 60 compradores: $G(0.2) = 0.6$ y $\text{lift}(0.2) = 3$.
4. El modelo perfecto pondría a los 100 compradores primero: $G(0.1) = 1$ y $\text{lift}(0.1) = 10 = 1/\pi$.
5. Si cada envío cuesta 20 pesos y cada compra deja 300, enviar al primer 10 % cuesta 2000 y deja $40 \cdot 300 = 12000$; enviar a toda la lista costaría 20000 y dejaría 30000.

:::figura[Lista sin modelo: sin separación la curva de ganancia sigue la diagonal y el lift ronda 1 en toda la lista.]{componente="MetricThreshold"}
```yaml
modo: ganancia
valores:
  fraccion: 0.2
  separacion: 0
  prevalencia: 0.1
semilla: 35
```
:::

## Propiedades

- **Extremos fijos:** $G(0) = 0$ y $G(1) = 1$; contactar a todos alcanza a todos.
- **Cóncava para buenos modelos:** la ganancia crece rápido al principio y se aplana después.
- **Relación con la ROC:** comparten el orden por puntuación; la ganancia usa la fracción total contactada en el eje horizontal, no la tasa de falsos positivos.
- **Lift decreciente:** en un buen modelo, el lift es máximo en la parte alta de la lista y tiende a 1 al final.
- **Cota del lift:** nunca supera $1/\pi$.

:::figura[Muy pocos compradores: con 2 % de positivos el lift en la parte alta de la lista puede ser muy grande, porque su máximo posible es 50.]{componente="MetricThreshold"}
```yaml
modo: ganancia
valores:
  fraccion: 0.05
  separacion: 2
  prevalencia: 0.02
```
:::

## Errores comunes

- **Comparar lifts de poblaciones con distinta prevalencia.** El lift máximo depende de $\pi$.
- **Leer el lift final.** Al contactar a todos, el lift vale 1 para cualquier modelo.
- **Ignorar los costos.** La mejor fracción a contactar depende del costo de cada contacto y del valor de cada positivo, y no solo de la forma de la curva.
- **Evaluar con los datos de entrenamiento.** La curva se ve mejor de lo que será con clientes nuevos.

:::figura[Modelo fuerte: con separación 3 la curva de ganancia se acerca a la del modelo perfecto en la parte alta de la lista.]{componente="MetricThreshold"}
```yaml
modo: ganancia
valores:
  fraccion: 0.1
  separacion: 3
  prevalencia: 0.1
```
:::

## Conexiones

Usan el mismo orden por puntuación que la [[curva-roc]] y traducen el [[umbral-de-decision]] a una fracción de la lista contactada. La decisión de cuántos contactar es un problema de [[matriz-de-costos-y-decisiones-sensibles-al-costo|matriz de costos]]. La ganancia en la fracción $q$ es la [[sensibilidad-o-recall|sensibilidad]] del clasificador que marca como positivos a esa fracción.

## Formulario

:::formula[Ganancia acumulada]
$$
G(q) = \frac{\text{positivos entre los } \lceil q n \rceil \text{ primeros}}{\text{positivos totales}}
$$

- $q$: fracción de la lista contactada; $n$: número de casos.
:::

:::formula[Lift]
$$
\text{lift}(q) = \frac{G(q)}{q}
$$

- Vale 1 para un orden al azar.
:::

:::formula[Modelo perfecto]
$$
G^{*}(q) = \min\Big(1, \frac{q}{\pi}\Big), \qquad \text{lift}^{*}(q) \le \frac{1}{\pi}
$$

- $\pi$: proporción de positivos.
:::
