---
id: prueba-a-b
titulo: Prueba A/B
titulo_en: A/B test
alias:
  - prueba AB
  - experimento controlado en línea
  - split test
modulo: 5
submodulo: '5.3'
orden: 1
nivel: intermedio
prerrequisitos:
  - aleatorizacion
  - distribucion-de-bernoulli
relaciones:
  - tipo: relacionado
    id: estudios-observacionales-vs-experimentales
etiquetas:
  - experimentación en línea
  - conversión
  - comparación de proporciones
  - producto digital
resumen: >
  Experimento en el que los usuarios de un producto digital se asignan al azar a la versión actual (A) o
  a una variante (B), y se compara una métrica entre ambos grupos para decidir si la variante es mejor.
formula: 'z = \frac{\hat{p}_B - \hat{p}_A}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: ab
    tasaA: 0.05
    efectoRelativo: 0.12
    visitasDiarias: 4000
    dias: 21
    metrica: Conversión a compra
    variantes: [Página actual, Página nueva]
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Una tienda en línea rediseña su página de pago y quiere saber si vende más. Comparar las ventas de este mes con las del mes pasado no sirve: cambian la temporada, las promociones y el tipo de visitantes. En una **prueba A/B**, cada visitante que llega se asigna al azar a la página actual (A) o a la nueva (B), durante el mismo periodo. Los dos grupos viven lo mismo, salvo la página, y cualquier diferencia sistemática en la tasa de compra se debe al cambio.

Es un experimento aleatorizado con dos particularidades: los usuarios llegan poco a poco, así que los datos se acumulan día con día, y las diferencias que importan suelen ser pequeñas, de unas décimas de punto porcentual. Por eso se necesitan muchos visitantes, y el resultado se reporta con un intervalo de confianza para la diferencia, que se estrecha conforme llegan más datos.

## Definición

:::definicion[Prueba A/B]
Una **prueba A/B** asigna aleatoriamente cada unidad (usuario, sesión, dispositivo) a la versión de control $A$ o a la variante $B$, típicamente con probabilidad $1/2$, y compara una métrica entre los grupos. Para una métrica binaria (conversión), con $x_A$ conversiones en $n_A$ usuarios de $A$ y $x_B$ en $n_B$ de $B$, las tasas estimadas son $\hat{p}_A = x_A/n_A$ y $\hat{p}_B = x_B/n_B$, y la prueba de dos proporciones usa
$$
z = \frac{\hat{p}_B - \hat{p}_A}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}, \qquad \hat{p} = \frac{x_A + x_B}{n_A + n_B}.
$$
:::

El intervalo de confianza aproximado de la diferencia es
$$
(\hat{p}_B - \hat{p}_A) \pm z_{1-\alpha/2}\sqrt{\frac{\hat{p}_A(1-\hat{p}_A)}{n_A} + \frac{\hat{p}_B(1-\hat{p}_B)}{n_B}},
$$
y la mejora relativa se reporta como $(\hat{p}_B - \hat{p}_A)/\hat{p}_A$. El número de usuarios y la duración se fijan antes de empezar con un análisis de potencia, y la decisión se toma al final.

:::nota[Qué significa cada símbolo]
- $A$, $B$: versión de control y variante.
- $n_A$, $n_B$: usuarios asignados a cada versión; $x_A$, $x_B$: conversiones.
- $\hat{p}_A$, $\hat{p}_B$: tasas de conversión estimadas; $\hat{p}$: tasa combinada de ambos grupos.
- $z$: estadístico de la prueba de dos proporciones.
- $z_{1-\alpha/2}$: cuantil de la normal estándar para la confianza $1 - \alpha$.
:::

## Cómo usar la visualización

Cada día llegan 4000 visitantes que se reparten al azar entre las dos páginas. La gráfica de arriba muestra la tasa de conversión acumulada de cada página; la de abajo, la diferencia con su intervalo de confianza de 95 %. El encabezado da la diferencia, el intervalo y el valor p del día actual.

Experimentos sugeridos:

- Observa que en los primeros días las tasas saltan y el intervalo es muy ancho; con el tiempo se estrecha alrededor de la diferencia real.
- Lleva la mejora real a 0: con esta semilla, la diferencia acumulada empieza lejos del cero y el intervalo lo excluye en 17 de los 21 días, porque cada día reutiliza los datos de los anteriores; al final se acerca al cero y el valor p del día 21 es 0.077. Quedarse con el día en que sale significativo es justo el problema de espiar resultados.
- Reduce las visitas diarias a 1000: al terminar los 21 días, el intervalo es unas dos veces más ancho y apenas se separa del cero.

## Ejemplo

Durante dos semanas, 8000 usuarios vieron la página actual y 8000 la nueva.

1. Conversiones: 400 en $A$ y 460 en $B$; $\hat{p}_A = 0.0500$ y $\hat{p}_B = 0.0575$.
2. Diferencia: $0.0075$, una mejora relativa de 15 %.
3. Tasa combinada: $\hat{p} = 860/16000 = 0.05375$; error estándar combinado $\sqrt{0.05375 \cdot 0.94625 \cdot 2/8000} = 0.00357$.
4. Estadístico: $z = 0.0075/0.00357 = 2.10$; valor p bilateral $0.035$.
5. Error estándar no agrupado, el que usa el intervalo: las varianzas de las tasas son $0.05 \cdot 0.95/8000 = 5.94 \times 10^{-6}$ y $0.0575 \cdot 0.9425/8000 = 6.77 \times 10^{-6}$, y su suma da $\sqrt{1.27 \times 10^{-5}} = 0.00357$; con tasas tan parecidas coincide con el agrupado hasta la quinta cifra decimal.
6. Intervalo de 95 %: $0.0075 \pm 1.96 \cdot 0.00357 = [0.0005,\ 0.0145]$: la página nueva mejora la conversión, aunque la mejora podría ser desde casi nada hasta 1.45 puntos.

:::figura[Una prueba A/B de un correo de bienvenida con un asunto nuevo: con 1500 envíos diarios durante 14 días, la diferencia de apertura se estima con un intervalo que todavía es amplio.]{componente="ABTestSimulator"}
```yaml
modo: ab
tasaA: 0.22
efectoRelativo: 0.05
visitasDiarias: 1500
dias: 14
metrica: Tasa de apertura
variantes: [Asunto actual, Asunto nuevo]
```
:::

## Propiedades

- **La aleatorización garantiza comparabilidad** entre los grupos, igual que en cualquier experimento.
- **El ancho del intervalo baja con la raíz del número de usuarios**: para estimar el doble de fino hacen falta cuatro veces más visitantes.
- **Los efectos relevantes suelen ser pequeños**, de modo que las pruebas A/B necesitan miles o millones de usuarios.
- **Mide el efecto en el periodo del experimento**; efectos que cambian con el tiempo, como la novedad, requieren cuidado adicional.

:::figura[Propiedad sin efecto real: si las dos páginas son igual de buenas, la diferencia acumulada oscila alrededor de cero y el intervalo lo contiene casi siempre.]{componente="ABTestSimulator"}
```yaml
modo: ab
tasaA: 0.05
efectoRelativo: 0
visitasDiarias: 4000
dias: 21
metrica: Conversión a compra
variantes: [Página actual, Página nueva]
```
:::

## Errores comunes

- **Comparar periodos distintos** (antes y después del cambio) en lugar de grupos simultáneos.
- **Detener la prueba en cuanto el valor p baja de 0.05**: revisar los resultados repetidamente infla los falsos positivos.
- **Elegir la métrica después de ver los datos**, entre decenas de métricas posibles: alguna saldrá significativa por azar.
- **Asignar por algo distinto del azar**, por ejemplo mostrar la variante solo a usuarios nuevos, que no son comparables con los recurrentes.

:::figura[Error de detener la prueba en cuanto el valor p baja de 0.05: en 400 pruebas sin ninguna diferencia real, revisadas en 21 días, la proporción que en algún momento muestra p menor que 0.05 es varias veces el 5 % nominal.]{componente="ABTestSimulator"}
```yaml
modo: espiar
experimentos: 400
revisiones: 21
usuariosPorRevision: 4000
tasa: 0.05
```
:::

## Conexiones

La prueba A/B es la [[aleatorizacion]] aplicada a productos digitales, con un [[tratamiento-y-grupo-de-control|grupo de control]] que ve la versión actual; por eso es un estudio [[estudios-observacionales-vs-experimentales|experimental]] y no observacional. Con métricas de conversión, cada usuario es un ensayo de [[distribucion-de-bernoulli|Bernoulli]] y la comparación es una prueba de dos proporciones. Su planeación usa el efecto mínimo detectable y la duración del experimento, y sus fallas típicas incluyen espiar resultados y el desajuste en la proporción de usuarios.

## Formulario

:::formula[Tasas de conversión estimadas]
$$
\hat{p}_A = \frac{x_A}{n_A}, \qquad \hat{p}_B = \frac{x_B}{n_B}
$$

- $\hat{p}_A$, $\hat{p}_B$: tasas estimadas de cada versión.
- $x_A$, $x_B$: conversiones; $n_A$, $n_B$: usuarios de cada versión.
:::

:::formula[Estadístico de dos proporciones]
$$
z = \frac{\hat{p}_B - \hat{p}_A}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}, \qquad \hat{p} = \frac{x_A + x_B}{n_A + n_B}
$$

- $z$: estadístico de la prueba, aproximadamente normal estándar si no hay diferencia.
- $\hat{p}_A$, $\hat{p}_B$: tasas de cada versión; $n_A$, $n_B$: usuarios; $x_A$, $x_B$: conversiones.
- $\hat{p}$: tasa combinada, que se usa bajo la hipótesis de igualdad.
:::

:::formula[Intervalo de confianza de la diferencia]
$$
(\hat{p}_B - \hat{p}_A) \pm z_{1-\alpha/2}\sqrt{\frac{\hat{p}_A(1-\hat{p}_A)}{n_A} + \frac{\hat{p}_B(1-\hat{p}_B)}{n_B}}
$$

- $\hat{p}_A$, $\hat{p}_B$: tasas de cada versión; $n_A$, $n_B$: usuarios.
- $z_{1-\alpha/2}$: cuantil de la normal estándar, 1.96 para 95 % de confianza; $\alpha$: uno menos el nivel de confianza.
- La raíz es el error estándar no agrupado, porque el intervalo no supone que las tasas sean iguales.
:::

:::formula[Mejora relativa]
$$
\text{mejora} = \frac{\hat{p}_B - \hat{p}_A}{\hat{p}_A}
$$

- $\hat{p}_A$, $\hat{p}_B$: tasas del control y de la variante.
- Expresa la diferencia como fracción de la tasa del control.
:::
